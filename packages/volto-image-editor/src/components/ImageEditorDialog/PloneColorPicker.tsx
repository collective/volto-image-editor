import { useEffect, useState } from 'react';
import { defineMessages, useIntl } from 'react-intl';
import {
  Button,
  ColorPicker as RACColorPicker,
  ColorSwatchPickerItem,
  Dialog,
  DialogTrigger,
  Popover,
  parseColor,
} from 'react-aria-components';
import type { Color } from 'react-aria-components';
import {
  ColorArea,
  ColorField,
  ColorSlider,
  ColorSwatch,
  ColorSwatchPicker,
} from '@plone/components';
import type { ColorPickerProps } from '@plone-collective/image-editor-core';
// Volto loads `@plone/components/dist/basic.css` in the CMS UI, where the
// editor opens; importing it here would ship it a second time.
import './PloneColorPicker.css';

const messages = defineMessages({
  hue: { id: 'Hue', defaultMessage: 'Hue' },
  hex: { id: 'Hex', defaultMessage: 'Hex' },
  palette: { id: 'Palette', defaultMessage: 'Palette' },
});

function toHsb(hex: string): Color {
  try {
    return parseColor(hex).toFormat('hsb');
  } catch {
    return parseColor('#000000').toFormat('hsb');
  }
}

/**
 * Plone's `@plone/components` color picker adapted for the image editor.
 * Keeps the working color in HSB so hue changes survive black/gray values,
 * and portals its popover into the editor's native `<dialog>` top layer.
 */
export default function PloneColorPicker({
  label,
  value,
  onChange,
  palette,
  portalContainer,
  disabled = false,
}: ColorPickerProps) {
  const intl = useIntl();
  const [color, setColor] = useState<Color>(() => toHsb(value));

  useEffect(() => {
    const normalized = value.slice(0, 7).toLowerCase();
    if (color.toString('hex').toLowerCase() !== normalized) {
      setColor(toHsb(value));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const handleChange = (next: Color) => {
    const hsb = next.toFormat('hsb');
    setColor(hsb);
    onChange(next.toString('hex'));
  };

  return (
    <RACColorPicker value={color} onChange={handleChange}>
      <DialogTrigger>
        <Button
          className="ie-colorpicker-trigger color-picker"
          aria-label={`${label}: ${value}`}
          isDisabled={disabled}
        >
          <ColorSwatch color={color} />
          <span className="ie-colorpicker-value">{value}</span>
        </Button>
        <Popover
          placement="bottom start"
          className="react-aria-Popover ie-plone-color-popover"
          UNSTABLE_portalContainer={portalContainer ?? undefined}
        >
          <Dialog
            className="color-picker-dialog ie-plone-color-dialog"
            aria-label={label}
          >
            {palette.length > 0 && (
              <ColorSwatchPicker
                className="react-aria-ColorSwatchPicker ie-plone-swatches"
                value={color}
                onChange={handleChange}
                aria-label={intl.formatMessage(messages.palette)}
              >
                {palette.map((hex) => (
                  <ColorSwatchPickerItem key={hex} color={hex}>
                    <ColorSwatch />
                  </ColorSwatchPickerItem>
                ))}
              </ColorSwatchPicker>
            )}
            <ColorArea
              colorSpace="hsb"
              xChannel="saturation"
              yChannel="brightness"
              aria-label={label}
            />
            <ColorSlider
              colorSpace="hsb"
              channel="hue"
              aria-label={intl.formatMessage(messages.hue)}
            />
            <ColorField
              label={intl.formatMessage(messages.hex)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.currentTarget.blur();
                }
              }}
            />
          </Dialog>
        </Popover>
      </DialogTrigger>
    </RACColorPicker>
  );
}
