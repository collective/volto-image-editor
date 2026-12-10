import type { Meta, StoryObj } from '@storybook/react-vite';
import { createFormStore, FormProvider } from '@plone/helpers';
import { WidgetContextProvider } from '@plone/cmsui/components/Form/WidgetContext';
import type {
  FileValue,
  FileWidgetProps,
} from '@plone/cmsui/components/FileWidget/FileWidget';
import { DesignWidget } from '../DesignWidget/DesignWidget';
import { ImageFileWidget } from './ImageFileWidget';
import { DESIGN, PHOTO, withSiteSettings } from '../../.storybook/fixtures';
import { expect, fn, within } from '../../.storybook/test';

// The schema of an Image's `image` field, as far as the widget reads it.
const IMAGE_SCHEMA = { factory: 'Image' } as FileWidgetProps['schema'];

type Args = {
  value: FileValue | null;
  design?: unknown;
  disabled?: boolean;
  onChange: (value: FileValue | null) => void;
};

/**
 * The image field of an Image's edit form, with the field that keeps its
 * layers, as the CMS UI renders them.
 */
function FormStory({ value, design, disabled, onChange }: Args) {
  const form = createFormStore<Record<string, unknown>>({
    initialValues: { image: value, image_design: design ?? null },
  });
  return (
    <FormProvider form={form}>
      <WidgetContextProvider mode="edit" path="/news/photo">
        <div style={{ display: 'grid', gap: '1rem', width: 480 }}>
          <ImageFileWidget
            name="image"
            label="Image"
            value={value}
            disabled={disabled}
            schema={IMAGE_SCHEMA}
            onChange={(next) => {
              onChange(next);
              form.setFieldValue('image', next);
            }}
          />
          <DesignWidget
            name="image_design"
            label="Image layers"
            value={(design as { layers?: unknown[] }) ?? null}
            onChange={(next) => form.setFieldValue('image_design', next)}
          />
        </div>
      </WidgetContextProvider>
    </FormProvider>
  );
}

const meta = {
  title: 'Image Editor/Widgets',
  render: (args) => <FormStory {...args} />,
  decorators: [withSiteSettings],
  parameters: {
    layout: 'centered',
    a11y: {
      // The size of the file, in the CMS UI's file widget, is at 4:1 on its
      // background, below the 4.5:1 of WCAG: a known issue of Plone Aurora's
      // CMS UI. See "Accessibility" in the guides.
      config: { rules: [{ id: 'color-contrast', enabled: false }] },
    },
    docs: {
      description: {
        component:
          "The CMS UI's file widget with an **Edit image** button, for the images the editor opens, and the widget of the field that keeps the layers of the image. The editor opens over the form.",
      },
    },
  },
  args: {
    value: PHOTO,
    onChange: fn(),
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ImageField: Story = {
  play: async ({ canvas, canvasElement, userEvent }) => {
    const edit = canvas.getByRole('button', { name: 'Edit image' });
    await expect(edit).toHaveAttribute('aria-haspopup', 'dialog');
    // The editor opens over the form, in `document.body`.
    await userEvent.click(edit);
    const page = within(canvasElement.ownerDocument.body);
    const cancel = await page.findByRole('button', { name: 'Cancel' });
    await userEvent.click(cancel);
    await expect(page.queryByRole('dialog')).not.toBeInTheDocument();
  },
};

export const WithLayers: Story = {
  args: { design: DESIGN },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('The image keeps 3 layers to edit it again.'),
    ).toBeVisible();
    await expect(
      canvas.getByRole('button', { name: 'Forget the layers' }),
    ).toBeVisible();
  },
};

export const SvgImage: Story = {
  name: 'An SVG, which the editor does not open',
  args: {
    value: { ...PHOTO, 'content-type': 'image/svg+xml', filename: 'logo.svg' },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole('button', { name: 'Edit image' }),
    ).not.toBeInTheDocument();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
};
