import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import config from '@plone/registry';
import type { ImageEditorProps } from '@plone-collective/image-editor-core';
import ImageEditorDialog, {
  base64Size,
  fileFromDataUrl,
  savedFilename,
} from './ImageEditorDialog';

const editorProps = vi.fn();

// The core editor draws on a canvas; a stand-in shows what it receives.
vi.mock('@plone-collective/image-editor-core', async (importOriginal) => {
  const core =
    await importOriginal<
      typeof import('@plone-collective/image-editor-core')
    >();
  return {
    ...core,
    ImageEditor: (props: ImageEditorProps) => {
      editorProps(props);
      return <p>The editor</p>;
    },
  };
});
vi.mock('@plone-collective/image-editor-core/styles.css', () => ({}));

const SHA = 'c'.repeat(64);
const PHOTO = {
  'content-type': 'image/jpeg',
  download: '/news/photo/@@images/image-400-abc.jpeg',
  filename: 'photo.jpg',
};

afterEach(() => {
  vi.unstubAllGlobals();
  editorProps.mockClear();
});

describe('savedFilename', () => {
  it('gives the extension of the saved format', () => {
    expect(savedFilename('photo.jpg', 'image/png')).toBe('photo.png');
    expect(savedFilename('photo', 'image/webp')).toBe('photo.webp');
    expect(savedFilename(undefined, 'image/jpeg')).toBe('image.jpg');
    expect(savedFilename('.hidden', 'image/gif')).toBe('image.gif');
    expect(savedFilename('photo', 'image/bmp')).toBe('photo.png');
  });
});

describe('fileFromDataUrl', () => {
  it('makes a file value of the image the editor gives', () => {
    expect(fileFromDataUrl('data:image/png;base64,AAAA', 'a.jpg')).toEqual({
      data: 'AAAA',
      encoding: 'base64',
      'content-type': 'image/png',
      filename: 'a.png',
      size: 3,
    });
    expect(base64Size('AA==')).toBe(1);
    expect(() => fileFromDataUrl('nope', 'a.jpg')).toThrow();
  });
});

describe('ImageEditorDialog', () => {
  const settings = {
    background_removal: true,
    max_canvas_size: 2000,
    export_format: 'image/webp',
    export_quality: 80,
    canvas_presets: [],
    fonts: ['Georgia, serif'],
    max_asset_size: 100,
  };

  it('opens the editor with the settings and services of the site', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(settings)));
    config.settings.imageEditor = { zoomSteps: [1, 2], maxCanvasSize: 10 };
    render(
      <ImageEditorDialog
        value={PHOTO}
        design={{ version: 1, width: 1, height: 1, layers: [] }}
        keepDesign={false}
        contextPath="/news/photo"
        locale="pt-br"
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    await screen.findByText('The editor');
    const props = editorProps.mock.lastCall![0];
    // Without the design field, the editor starts from the image.
    expect(props.design).toBeNull();
    expect(props.src).toBe(PHOTO.download);
    expect(props.sourceType).toBe('image/jpeg');
    expect(props.locale).toBe('pt-br');
    expect(props.settings).toMatchObject({
      zoomSteps: [1, 2],
      maxCanvasSize: 2000,
      exportFormat: 'image/webp',
      fonts: ['Georgia, serif'],
    });
    expect(props.services.removeBackground).toBeTypeOf('function');
  });

  it('gives back the image and the design, keeping the stored assets', async () => {
    const fetchMock = vi.fn(async (url: string) =>
      url === '/@image-editor-settings'
        ? Response.json(null, { status: 404 })
        : new Response(new Blob(['x'], { type: 'image/png' })),
    );
    vi.stubGlobal('fetch', fetchMock);
    const saved = {
      version: 1,
      width: 1,
      height: 1,
      layers: [
        {
          id: 'a',
          type: 'image',
          src: `/news/photo/@@image-design-asset/${SHA}`,
        },
      ],
    };
    const onSave = vi.fn();
    render(
      <ImageEditorDialog
        value={PHOTO}
        design={saved}
        keepDesign
        contextPath="/news/photo"
        onSave={onSave}
        onClose={vi.fn()}
      />,
    );
    await screen.findByText('The editor');
    const props = editorProps.mock.lastCall![0];
    expect(props.design).toBe(saved);
    expect(props.src).toBeNull();
    expect(props.services.removeBackground).toBeUndefined();
    await act(() =>
      props.onSave({
        dataUrl: 'data:image/jpeg;base64,AAAA',
        contentType: 'image/jpeg',
        width: 1,
        height: 1,
        design: saved,
      }),
    );
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    const [file, design] = onSave.mock.calls[0];
    expect(file).toMatchObject({ filename: 'photo.jpg', data: 'AAAA' });
    // The stored asset goes back as it is: the server knows it.
    expect(design.layers[0].src).toBe(
      `/news/photo/@@image-design-asset/${SHA}`,
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
