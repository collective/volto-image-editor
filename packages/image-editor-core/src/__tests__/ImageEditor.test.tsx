import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ImageEditor from '../components/ImageEditor';
import { emptyDesign } from '../model/defaults';
import type { Design } from '../model/types';

vi.mock('../render/export', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../render/export')>()),
  exportDesign: vi.fn(async () => ({
    dataUrl: 'data:image/png;base64,AAAA',
    contentType: 'image/png',
  })),
}));

vi.mock('../render/images', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../render/images')>()),
  naturalSize: vi.fn(async () => ({ width: 400, height: 200 })),
}));

const design = (): Design => ({
  ...emptyDesign(800, 600),
  layers: [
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

const setup = (props: Partial<Parameters<typeof ImageEditor>[0]> = {}) => {
  const onSave = vi.fn();
  const onCancel = vi.fn();
  render(
    <ImageEditor
      design={design()}
      onSave={onSave}
      onCancel={onCancel}
      {...props}
    />,
  );
  return { onSave, onCancel };
};

const layersList = () =>
  within(screen.getByRole('navigation', { name: 'Layers' }));

describe('ImageEditor', () => {
  beforeEach(() => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });
  afterEach(() => vi.restoreAllMocks());

  it('is a dialog named by its title, with a toolbar', () => {
    setup({ title: 'Edit photo.jpg' });
    expect(screen.getByRole('dialog', { name: 'Edit photo.jpg' })).toBeTruthy();
    expect(screen.getByRole('toolbar', { name: 'Editor tools' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveProperty(
      'disabled',
      true,
    );
  });

  it('adds a text layer, selects it and announces it', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Add text' }));
    expect(
      layersList().getByRole('button', { name: /^Your text/, pressed: true }),
    ).toBeTruthy();
    expect(screen.getByText('Your text added.')).toBeTruthy();
    const content = screen.getByLabelText('Content');
    fireEvent.change(content, { target: { value: 'Hello\nworld' } });
    expect(layersList().getByRole('button', { name: /^Hello/ })).toBeTruthy();
  });

  it('selects from the list and moves the layer with the arrow keys', () => {
    setup();
    fireEvent.click(layersList().getByRole('button', { name: /^Box/ }));
    expect(screen.getByText('Box selected, layer 1 of 1.')).toBeTruthy();
    const shell = screen
      .getByRole('toolbar')
      .closest('.ie-shell') as HTMLElement;
    fireEvent.keyDown(shell, { key: 'ArrowRight', shiftKey: true });
    fireEvent.keyDown(shell, { key: 'ArrowDown' });
    expect((screen.getByLabelText('X') as HTMLInputElement).value).toBe('20');
    expect((screen.getByLabelText('Y') as HTMLInputElement).value).toBe('21');
    expect(screen.getByText('Box at 20, 21.')).toBeTruthy();
    fireEvent.keyDown(shell, { key: 'z', ctrlKey: true });
    expect((screen.getByLabelText('X') as HTMLInputElement).value).toBe('10');
  });

  it('changes a layer from the properties panel, in one undo step per field', () => {
    setup();
    fireEvent.click(layersList().getByRole('button', { name: /^Box/ }));
    const width = screen.getByLabelText('Width');
    fireEvent.change(width, { target: { value: '1' } });
    fireEvent.change(width, { target: { value: '15' } });
    fireEvent.change(width, { target: { value: '150' } });
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect((screen.getByLabelText('Width') as HTMLInputElement).value).toBe(
      '100',
    );
  });

  it('hides, locks, reorders and deletes layers', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Add a shape' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Star' }));
    const rows = () => layersList().getAllByRole('listitem');
    expect(rows()[0].textContent).toContain('Star');
    fireEvent.click(layersList().getByRole('button', { name: 'Hide Box' }));
    expect(layersList().getByRole('button', { name: 'Show Box' })).toBeTruthy();
    fireEvent.click(layersList().getByRole('button', { name: 'Lock Box' }));
    expect(
      layersList().getByRole('button', { name: 'Unlock Box' }),
    ).toBeTruthy();
    fireEvent.keyDown(layersList().getByRole('button', { name: /^Star/ }), {
      key: 'ArrowDown',
      altKey: true,
    });
    expect(rows()[0].textContent).toContain('Box');
    expect(screen.getByText('Star is now layer 2 of 2.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(rows()).toHaveLength(1);
  });

  it('shows the canvas properties when nothing is selected', () => {
    setup();
    expect(screen.getByRole('heading', { name: 'Canvas' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Preset'), {
      target: { value: 'Square' },
    });
    expect((screen.getByLabelText('Width') as HTMLInputElement).value).toBe(
      '1080',
    );
    fireEvent.click(screen.getByLabelText('Transparent'));
    expect(
      screen.getByRole('group', { name: /Canvas, 1080 by 1080/ }).className,
    ).toContain('ie-page-transparent');
  });

  it('saves the flattened image and the design', async () => {
    const { onSave } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    const result = onSave.mock.calls[0][0];
    expect(result.dataUrl).toBe('data:image/png;base64,AAAA');
    expect(result.design.layers[0].id).toBe('box');
    expect([result.width, result.height]).toEqual([800, 600]);
  });

  it('cancels at once when nothing changed, and asks otherwise', () => {
    const { onCancel } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(window.confirm).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Add text' }));
    vi.mocked(window.confirm).mockReturnValue(false);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(window.confirm).toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('crops an image layer with the keyboard', () => {
    setup({
      design: {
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
        ],
      },
    });
    fireEvent.click(layersList().getByRole('button', { name: /^Photo/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Crop' }));
    const frame = screen.getByRole('application', { name: 'Crop frame' });
    expect(document.activeElement).toBe(frame);
    fireEvent.click(screen.getByRole('radio', { name: '1:1' }));
    fireEvent.keyDown(frame, { key: 'Enter' });
    expect((screen.getByLabelText('Width') as HTMLInputElement).value).toBe(
      '200',
    );
    // The picture was all there was: the canvas is cropped with it.
    expect((screen.getByLabelText('X') as HTMLInputElement).value).toBe('0');
  });

  it('adds images of the site', async () => {
    const searchImages = vi.fn(async () => [
      {
        id: '1',
        title: 'Logo',
        url: '/logo/@@images/image',
        thumbnail: '/logo/@@images/image/thumb',
      },
    ]);
    setup({ services: { searchImages } });
    fireEvent.click(
      screen.getByRole('button', { name: 'Add an image from the site' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Images of the site',
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 350));
    });
    expect(within(dialog).getByRole('status').textContent).toBe(
      '1 images found.',
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'Logo' }));
    await waitFor(() =>
      expect(layersList().getByRole('button', { name: /^Logo/ })).toBeTruthy(),
    );
  });

  it('speaks the language of the site', async () => {
    setup({ locale: 'pt-br' });
    expect(await screen.findByRole('button', { name: 'Salvar' })).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Camadas' })).toBeTruthy();
  });

  it('reorders layers with visible up and down arrow buttons', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Add a shape' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Star' }));
    const rows = () => layersList().getAllByRole('listitem');
    expect(rows()[0].textContent).toContain('Star');
    const moveDown = layersList().getByRole('button', {
      name: 'Move Star down',
    });
    const moveUpTop = layersList().getByRole('button', {
      name: 'Move Star up',
    });
    expect((moveUpTop as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(moveDown);
    expect(rows()[0].textContent).toContain('Box');
    fireEvent.click(layersList().getByRole('button', { name: 'Move Star up' }));
    expect(rows()[0].textContent).toContain('Star');
  });

  it('updates text color with the built-in and custom color pickers', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Add text' }));
    fireEvent.click(screen.getByRole('button', { name: /^Color:/ }));
    fireEvent.click(screen.getByRole('button', { name: '#007eb1' }));
    const svgText = document.querySelector('.ie-layer-text svg text');
    expect(svgText?.getAttribute('fill')).toBe('#007eb1');
  });

  it('enters and exits magic wand & eraser background mode', async () => {
    setup({
      design: {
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
        ],
      },
    });
    fireEvent.click(layersList().getByRole('button', { name: /^Photo/ }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Magic wand & eraser' }),
    );
    // The tool loads when it is first used.
    expect(
      await screen.findByRole('application', {
        name: 'Background mask canvas',
      }),
    ).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Wand erase' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Wand restore' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Eraser' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Restore brush' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(
      screen.queryByRole('application', { name: 'Background mask canvas' }),
    ).toBeNull();
  });
});
