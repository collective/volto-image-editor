import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  editorServices,
  fetchServerSettings,
  isDesignAsset,
  removeBackground,
  resolveUrl,
  searchImages,
  toEditorSettings,
  type ServerSettings,
} from './backend';

const SHA = 'a'.repeat(64);

const SETTINGS: ServerSettings = {
  background_removal: true,
  max_canvas_size: 4096,
  export_format: 'auto',
  export_quality: 92,
  canvas_presets: [{ label: 'Square', width: 1080, height: 1080 }],
  fonts: [],
  max_asset_size: 1024,
};

const mockFetch = (response: Response) => {
  const fetchMock = vi.fn().mockResolvedValue(response);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('isDesignAsset', () => {
  it('recognizes the assets of a design', () => {
    expect(isDesignAsset(`/news/photo/@@image-design-asset/${SHA}`)).toBe(true);
    expect(isDesignAsset('/news/photo/@@images/image/huge')).toBe(false);
  });

  it('does not take a route URL for the stored asset', () => {
    expect(
      isDesignAsset(
        `/@image-editor-asset/news/photo/@@image-design-asset/${SHA}`,
      ),
    ).toBe(false);
  });
});

describe('resolveUrl', () => {
  it('loads the assets of a design through the asset route', () => {
    expect(resolveUrl(`/news/photo/@@image-design-asset/${SHA}`)).toBe(
      `/@image-editor-asset/news/photo/@@image-design-asset/${SHA}`,
    );
  });

  it('leaves images, data and blob URLs as they are', () => {
    expect(resolveUrl('/news/photo/@@images/image/huge')).toBe(
      '/news/photo/@@images/image/huge',
    );
    expect(resolveUrl('data:image/png;base64,AA==')).toBe(
      'data:image/png;base64,AA==',
    );
    expect(resolveUrl('blob:http://localhost/1')).toBe(
      'blob:http://localhost/1',
    );
  });

  it('is idempotent', () => {
    const once = resolveUrl(`/photo/@@image-design-asset/${SHA}`);
    expect(resolveUrl(once)).toBe(once);
  });
});

describe('fetchServerSettings', () => {
  it('reads the settings route', async () => {
    const fetchMock = mockFetch(Response.json(SETTINGS));
    await expect(fetchServerSettings()).resolves.toEqual(SETTINGS);
    expect(fetchMock.mock.calls[0][0]).toBe('/@image-editor-settings');
  });

  it('is null without the backend add-on', async () => {
    mockFetch(Response.json(null, { status: 404 }));
    await expect(fetchServerSettings()).resolves.toBeNull();
  });
});

describe('toEditorSettings', () => {
  it('maps the server settings, keeping the default fonts when none', () => {
    expect(toEditorSettings(SETTINGS)).toEqual({
      maxCanvasSize: 4096,
      exportFormat: 'auto',
      exportQuality: 92,
      canvasPresets: SETTINGS.canvas_presets,
      fonts: undefined,
      maxAssetSize: 1024,
    });
    expect(toEditorSettings(null)).toEqual({});
  });
});

describe('searchImages', () => {
  it('searches the images of the site through the search route', async () => {
    const fetchMock = mockFetch(
      Response.json({
        items: [{ '@id': '/news/photo', UID: 'uid-1', title: 'Photo' }],
      }),
    );
    const results = await searchImages(' sea (blue)* ');
    const url = new URL(fetchMock.mock.calls[0][0], 'http://localhost');
    expect(url.pathname).toBe('/@search');
    expect(url.searchParams.get('portal_type')).toBe('Image');
    expect(url.searchParams.get('SearchableText')).toBe('sea  blue');
    expect(results).toEqual([
      {
        id: 'uid-1',
        title: 'Photo',
        url: '/news/photo/@@images/image/huge',
        thumbnail: '/news/photo/@@images/image/preview',
      },
    ]);
  });

  it('lists the recent images without words', async () => {
    const fetchMock = mockFetch(Response.json({ items: [] }));
    await searchImages('');
    const url = new URL(fetchMock.mock.calls[0][0], 'http://localhost');
    expect(url.searchParams.has('SearchableText')).toBe(false);
    expect(url.searchParams.get('sort_on')).toBe('modified');
  });
});

describe('removeBackground', () => {
  it('posts the image to the route of the context', async () => {
    const fetchMock = mockFetch(
      Response.json({ image: 'data:image/png;base64,BB==' }),
    );
    await expect(
      removeBackground('/news/photo', 'data:image/png;base64,AA=='),
    ).resolves.toBe('data:image/png;base64,BB==');
    expect(fetchMock.mock.calls[0][0]).toBe(
      '/@image-editor-remove-background/news/photo',
    );
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      image: 'data:image/png;base64,AA==',
    });
  });

  it('posts to the bare route at the site root', async () => {
    const fetchMock = mockFetch(Response.json({ image: 'data:,' }));
    await removeBackground('/', 'data:,');
    expect(fetchMock.mock.calls[0][0]).toBe('/@image-editor-remove-background');
  });

  it('fails with the message of the server', async () => {
    mockFetch(
      Response.json({ message: 'Background removal is off' }, { status: 503 }),
    );
    await expect(removeBackground('/a', 'data:,')).rejects.toThrow(
      'Background removal is off',
    );
  });
});

describe('editorServices', () => {
  it('offers background removal only when the site has it on', () => {
    expect(editorServices(SETTINGS, '/a').removeBackground).toBeTypeOf(
      'function',
    );
    expect(
      editorServices({ ...SETTINGS, background_removal: false }, '/a')
        .removeBackground,
    ).toBeUndefined();
    expect(editorServices(null, '/a').removeBackground).toBeUndefined();
    expect(editorServices(null, '/a').resolveUrl).toBe(resolveUrl);
  });
});
