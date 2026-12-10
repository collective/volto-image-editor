import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import ImageEditorDialog from './ImageEditorDialog';
import type { ImageEditorDialogProps } from './ImageEditorDialog';
import {
  DESIGN,
  PHOTO,
  TRANSPARENT_DESIGN,
  withSiteSettings,
} from '../../.storybook/fixtures';
import { expect, fn, within } from '../../.storybook/test';

/**
 * The editor as the image widget opens it: from an "Edit image" button,
 * which opens it again after a cancel.
 */
function DialogStory({ onSave, onClose, ...props }: ImageEditorDialogProps) {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ padding: '1rem' }}>
      <button type="button" onClick={() => setOpen(true)}>
        Edit image
      </button>
      {open && (
        <ImageEditorDialog
          {...props}
          onClose={() => {
            onClose();
            setOpen(false);
          }}
          onSave={(value, design) => {
            onSave(value, design);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

const meta = {
  title: 'Image Editor/Editor',
  component: ImageEditorDialog,
  render: (args) => <DialogStory {...args} />,
  decorators: [withSiteSettings],
  parameters: {
    layout: 'fullscreen',
    // The editor opens in `document.body`, outside the story.
    a11y: { context: 'body' },
    docs: {
      description: {
        component:
          "The editor in Plone Aurora: the core's editor in Quanta's colours, with Quanta's color picker, the settings of the site, and its services through the add-on's routes. The image widget opens it.",
      },
    },
  },
  args: {
    value: PHOTO,
    keepDesign: true,
    contextPath: '/news/photo',
    locale: 'en',
    onSave: fn(),
    onClose: fn(),
  },
} satisfies Meta<typeof ImageEditorDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithLayers: Story = {
  args: { design: DESIGN },
  play: async ({ canvasElement, userEvent }) => {
    const page = within(canvasElement.ownerDocument.body);
    const layers = await page.findByRole('navigation', { name: 'Layers' });
    await expect(layers).toHaveTextContent('Headline');
    await userEvent.click(page.getByRole('button', { name: 'Add text' }));
    await expect(layers).toHaveTextContent('Text');
    // Quanta's color picker for the new text, which opens in the editor's
    // dialog, where it can be used
    await userEvent.click(page.getByRole('button', { name: /^Color: #/ }));
    const picker = await page.findByRole('dialog', { name: 'Color' });
    await expect(
      within(picker).getByRole('textbox', { name: 'Hex' }),
    ).toBeInTheDocument();
  },
};

export const FromAnImage: Story = {};

export const TransparentCanvas: Story = {
  args: { design: TRANSPARENT_DESIGN },
};

export const InPortuguese: Story = {
  args: { design: DESIGN, locale: 'pt-br' },
};

export const WithoutTheBackendAddOn: Story = {
  parameters: { siteSettings: null },
};
