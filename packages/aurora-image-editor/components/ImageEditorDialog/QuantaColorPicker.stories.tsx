import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  DEFAULT_SETTINGS,
  type ColorPickerProps,
} from '@plone-collective/image-editor-core';
import { QuantaColorPicker } from './QuantaColorPicker';
import { expect, fn } from '../../.storybook/test';
import '@plone-collective/image-editor-core/styles.css';
import '../../styles/editor.css';

/**
 * The picker in the editor's styles, with a text in the color it picks. Its
 * popover opens in the story, as it opens in the editor's dialog.
 */
function PickerStory({ value: initial, onChange, ...props }: ColorPickerProps) {
  const [value, setValue] = useState(initial);
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  return (
    <div className="ie-editor" style={{ display: 'grid', gap: '1rem' }}>
      <QuantaColorPicker
        {...props}
        value={value}
        portalContainer={container}
        onChange={(color) => {
          onChange(color);
          setValue(color);
        }}
      />
      <p style={{ color: value, fontSize: '1.5rem', fontWeight: 700 }}>
        The text in {value}
      </p>
      <div ref={setContainer} />
    </div>
  );
}

const meta = {
  title: 'Image Editor/Quanta ColorPicker',
  component: QuantaColorPicker,
  render: (args) => <PickerStory {...args} />,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          "The editor's color picker in Plone Aurora: Quanta's button, popover and swatches, with React Aria's color area, hue slider and hex field. The add-on gives it to the editor in place of the core's own.",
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
} satisfies Meta<typeof QuantaColorPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: /^Text color: #007eb1/ }),
    );
    // Its popover fades in: in the page, before it's visible.
    await expect(
      await canvas.findByRole('dialog', { name: 'Text color' }),
    ).toBeInTheDocument();
    const hex = canvas.getByRole('textbox', { name: 'Hex' });
    await userEvent.clear(hex);
    await userEvent.type(hex, '#d0220b{Enter}');
    await expect(args.onChange).toHaveBeenLastCalledWith('#d0220b');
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

export const Disabled: Story = {
  args: { disabled: true },
};
