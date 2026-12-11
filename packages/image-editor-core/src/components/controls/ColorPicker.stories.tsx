import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import ColorPicker from './ColorPicker';
import type { ColorPickerProps } from '../context';
import { DEFAULT_SETTINGS } from '../../model/defaults';
import { expect, fn } from '../../../.storybook/test';
import '../../styles.css';

/** The picker in the editor's styles, with a text in the color it picks. */
function PickerStory({ value: initial, onChange, ...props }: ColorPickerProps) {
  const [value, setValue] = useState(initial);
  return (
    <div className="ie-editor" style={{ display: 'grid', gap: '1rem' }}>
      <ColorPicker
        {...props}
        value={value}
        onChange={(color) => {
          onChange(color);
          setValue(color);
        }}
      />
      <p style={{ color: value, fontSize: '1.5rem', fontWeight: 700 }}>
        The text in {value}
      </p>
    </div>
  );
}

const meta = {
  title: 'Image Editor/ColorPicker',
  component: ColorPicker,
  render: (args) => <PickerStory {...args} />,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          "The editor's own color picker: a button with the color, which opens the palette of the site, a saturation and brightness area, a hue slider and the hex code. A host can replace it, as the Volto add-on does with Plone's components and the Aurora add-on with Quanta's.",
      },
    },
  },
  args: {
    label: 'Text color',
    value: '#007eb1',
    palette: DEFAULT_SETTINGS.colors,
    portalContainer: null,
    onChange: fn(),
  },
} satisfies Meta<typeof ColorPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Text color: #007eb1' }),
    );
    const picker = await canvas.findByRole('dialog', { name: 'Text color' });
    await expect(picker).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: '#2e8540' }));
    await expect(args.onChange).toHaveBeenCalledWith('#2e8540');
  },
};

export const StartingFromBlack: Story = {
  args: { value: '#000000' },
};

export const CustomSitePalette: Story = {
  args: {
    value: '#8a1538',
    palette: ['#8a1538', '#005b96', '#2e8540', '#f29f05', '#1f2328', '#ffffff'],
  },
};

export const WithoutPalette: Story = {
  args: { palette: [] },
};

export const Disabled: Story = {
  args: { disabled: true },
};
