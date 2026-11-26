import { useState } from 'react';
import {
  ColorPicker as CoreColorPicker,
  DEFAULT_SETTINGS,
} from '@plone-collective/image-editor-core';
import PloneColorPicker from './PloneColorPicker';
import '@plone-collective/image-editor-core/styles.css';
// In Volto, the CMS UI loads it; Storybook does not.
import '@plone/components/dist/basic.css';

const meta = {
  title: 'Image Editor/Plone ColorPicker',
  component: PloneColorPicker,
  parameters: { layout: 'padded' },
};

export default meta;

function PlonePickerDemo({
  initial = '#007eb1',
  palette = DEFAULT_SETTINGS.colors,
  disabled = false,
}: {
  initial?: string;
  palette?: string[];
  disabled?: boolean;
}) {
  const [value, setValue] = useState(initial);
  return (
    <div style={{ display: 'grid', gap: '1rem', maxWidth: 320 }}>
      <PloneColorPicker
        label="Text color"
        value={value}
        palette={palette}
        portalContainer={null}
        disabled={disabled}
        onChange={setValue}
      />
      <div
        style={{
          padding: '1rem',
          borderRadius: 6,
          background: '#f5f6f8',
          color: value,
          fontSize: '1.5rem',
          fontWeight: 700,
        }}
      >
        Preview text ({value})
      </div>
    </div>
  );
}

export const Default = () => <PlonePickerDemo />;

export const StartingFromBlack = () => <PlonePickerDemo initial="#000000" />;

export const CustomSitePalette = () => (
  <PlonePickerDemo
    initial="#8a1538"
    palette={['#8a1538', '#005b96', '#2e8540', '#f29f05', '#1f2328', '#ffffff']}
  />
);

export const Disabled = () => <PlonePickerDemo disabled />;

export const CoreFallbackPicker = () => {
  const [value, setValue] = useState('#e0367a');
  return (
    <div style={{ display: 'grid', gap: '1rem', maxWidth: 320 }}>
      <CoreColorPicker
        label="Fallback color"
        value={value}
        palette={DEFAULT_SETTINGS.colors}
        portalContainer={null}
        onChange={setValue}
      />
      <p style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span
          aria-hidden="true"
          style={{
            width: '1.5rem',
            height: '1.5rem',
            borderRadius: 3,
            background: value,
          }}
        />
        Selected: {value}
      </p>
    </div>
  );
};
