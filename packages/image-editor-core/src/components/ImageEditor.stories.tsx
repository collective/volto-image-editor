import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import ImageEditor from './ImageEditor';
import type { ImageEditorProps } from './ImageEditor';
import type { SaveResult } from '../model/types';
import {
  DESIGN,
  MOCK_SERVICES,
  PICTURE,
  SUBJECT_DESIGN,
  TRANSPARENT_DESIGN,
  makeSampleGif,
} from '../../.storybook/fixtures';
import { expect, fn, within } from '../../.storybook/test';
import '../styles.css';

/**
 * The editor as a host opens it: from an "Edit image" button, which opens it
 * again after a cancel, and shows what it saved.
 */
function EditorStory({ onSave, onCancel, ...props }: ImageEditorProps) {
  const [open, setOpen] = useState(true);
  const [result, setResult] = useState<SaveResult | null>(null);
  return (
    <div style={{ padding: '1rem' }}>
      <button type="button" onClick={() => setOpen(true)}>
        Edit image
      </button>
      {result && (
        <div style={{ marginTop: '1rem' }}>
          <p>
            Saved {result.contentType} ({result.width}×{result.height})
          </p>
          <img
            src={result.dataUrl}
            alt="The saved result"
            style={{ maxWidth: 420, border: '1px solid #d0d4da' }}
          />
        </div>
      )}
      {open && (
        <ImageEditor
          {...props}
          onCancel={() => {
            onCancel();
            setOpen(false);
          }}
          onSave={(saved) => {
            onSave(saved);
            setResult(saved);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

const meta = {
  title: 'Image Editor/Editor',
  component: ImageEditor,
  render: (args) => <EditorStory {...args} />,
  parameters: {
    layout: 'fullscreen',
    // The editor opens in `document.body`, outside the story.
    a11y: { context: 'body' },
    docs: {
      description: {
        component:
          'The editor, with its own color picker: a modal dialog with the toolbar, the canvas, the layers and the properties of the selected layer. Each add-on opens it from the image fields of its forms, with its own color picker.',
      },
    },
  },
  args: {
    title: 'landscape.png',
    services: MOCK_SERVICES,
    onSave: fn(),
    onCancel: fn(),
  },
} satisfies Meta<typeof ImageEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithLayers: Story = {
  args: { design: DESIGN },
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const page = within(canvasElement.ownerDocument.body);
    const dialog = within(await page.findByRole('dialog'));
    const layers = await dialog.findByRole('navigation', { name: 'Layers' });
    await expect(layers).toHaveTextContent('Headline');
    await expect(
      dialog.getByRole('toolbar', { name: 'Editor tools' }),
    ).toBeVisible();
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }));
    await expect(args.onCancel).toHaveBeenCalled();
    await expect(page.queryByRole('dialog')).not.toBeInTheDocument();
    // The host opens it again.
    await userEvent.click(canvas.getByRole('button', { name: 'Edit image' }));
    await expect(
      await page.findByRole('navigation', { name: 'Layers' }),
    ).toBeVisible();
  },
};

export const FromAnImage: Story = {
  args: { src: PICTURE },
};

export const WithBackgroundTools: Story = {
  args: { design: SUBJECT_DESIGN, title: 'mascot.png' },
};

export const AnimatedGif: Story = {
  loaders: [async () => ({ gif: makeSampleGif() })],
  render: (args, { loaded }) => (
    <EditorStory
      {...args}
      design={{
        version: 1,
        width: 320,
        height: 240,
        background: '#ffffff',
        layers: [
          {
            id: 'gif',
            type: 'image',
            name: 'Bouncing dot',
            x: 0,
            y: 0,
            width: 320,
            height: 240,
            src: loaded.gif as string,
          },
          {
            id: 'caption',
            type: 'text',
            name: 'Caption',
            x: 20,
            y: 180,
            width: 280,
            height: 44,
            text: 'Animated GIF',
            fontSize: 32,
            bold: true,
            align: 'center',
            color: '#14394f',
          },
        ],
      }}
    />
  ),
  args: { title: 'animation.gif', sourceType: 'image/gif' },
};

export const InPortuguese: Story = {
  args: { design: DESIGN, locale: 'pt-br' },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    await expect(
      await page.findByRole('button', { name: 'Cancelar' }),
    ).toBeVisible();
  },
};

export const TransparentCanvas: Story = {
  args: { design: TRANSPARENT_DESIGN, title: 'badge.png' },
};

export const MinimalTools: Story = {
  args: {
    src: PICTURE,
    title: 'restricted.png',
    settings: {
      tools: {
        images: false,
        shapes: false,
        filters: false,
        backgroundRemoval: false,
      },
    },
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    await expect(
      await page.findByRole('button', { name: 'Add text' }),
    ).toBeVisible();
    await expect(
      page.queryByRole('button', { name: 'Add shape' }),
    ).not.toBeInTheDocument();
  },
};
