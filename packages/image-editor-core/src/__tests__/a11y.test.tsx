import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { axe } from 'jest-axe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ImageEditor from '../components/ImageEditor';
import { emptyDesign } from '../model/defaults';
import type { Design } from '../model/types';

vi.mock('../render/images', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../render/images')>()),
  naturalSize: vi.fn(async () => ({ width: 400, height: 200 })),
}));

const design = (): Design => ({
  ...emptyDesign(400, 200),
  layers: [
    {
      id: 'photo',
      type: 'image',
      x: 0,
      y: 0,
      width: 400,
      height: 200,
      src: 'data:image/png;base64,AA',
      name: 'Photo',
    },
    {
      id: 'box',
      type: 'shape',
      shape: 'rectangle',
      x: 10,
      y: 20,
      width: 100,
      height: 50,
      name: 'Box',
    },
  ],
});

const setup = (props: Partial<Parameters<typeof ImageEditor>[0]> = {}) =>
  render(
    <ImageEditor
      design={design()}
      title="Edit photo.jpg"
      onSave={vi.fn()}
      onCancel={vi.fn()}
      {...props}
    />,
  );

const layersList = () =>
  within(screen.getByRole('navigation', { name: 'Layers' }));

const violations = async () => (await axe(document.body)).violations;

describe('accessibility', () => {
  beforeEach(() => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });
  afterEach(() => vi.restoreAllMocks());

  it('has no violations when the editor opens', async () => {
    setup();
    expect(await violations()).toEqual([]);
  });

  it('has no violations with a text layer selected', async () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Add text' }));
    expect(screen.getByLabelText('Content')).toBeTruthy();
    expect(await violations()).toEqual([]);
  });

  it('has no violations with a shape selected', async () => {
    setup();
    fireEvent.click(layersList().getByRole('button', { name: /^Box/ }));
    expect(await violations()).toEqual([]);
  });

  it('has no violations with the shape menu open', async () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Add a shape' }));
    expect(screen.getByRole('menuitem', { name: 'Star' })).toBeTruthy();
    expect(await violations()).toEqual([]);
  });

  it('has no violations while cropping an image', async () => {
    setup();
    fireEvent.click(layersList().getByRole('button', { name: /^Photo/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Crop' }));
    expect(
      screen.getByRole('application', { name: 'Crop frame' }),
    ).toBeTruthy();
    expect(await violations()).toEqual([]);
  });

  it('has no violations while masking the background', async () => {
    setup();
    fireEvent.click(layersList().getByRole('button', { name: /^Photo/ }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Magic wand & eraser' }),
    );
    expect(
      await screen.findByRole('application', {
        name: 'Background mask canvas',
      }),
    ).toBeTruthy();
    expect(await violations()).toEqual([]);
  });

  it('has no violations in the dialog of the images of the site', async () => {
    setup({
      services: {
        searchImages: vi.fn(async () => [
          {
            id: '1',
            title: 'Logo',
            url: '/logo/@@images/image',
            thumbnail: '/logo/@@images/image/thumb',
          },
        ]),
      },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Add an image from the site' }),
    );
    await screen.findByRole('dialog', { name: 'Images of the site' });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 350));
    });
    expect(await violations()).toEqual([]);
  });
});
