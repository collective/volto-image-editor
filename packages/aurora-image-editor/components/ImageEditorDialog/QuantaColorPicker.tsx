import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ColorArea,
  ColorField,
  ColorPicker as AriaColorPicker,
  ColorSlider,
  ColorThumb,
  Input,
  Label,
  SliderTrack,
  parseColor,
  type Color,
} from 'react-aria-components';
import {
  Button,
  ColorSwatch,
  ColorSwatchPicker,
  ColorSwatchPickerItem,
  Dialog,
  DialogTrigger,
  Popover,
} from '@plone/quanta';
import type { ColorPickerProps } from '@plone-collective/image-editor-core';

function toHsb(hex: string): Color {
  try {
    return parseColor(hex).toFormat('hsb');
  } catch {
    return parseColor('#000000').toFormat('hsb');
  }
}

/**
 * The editor's color picker in Quanta, the design system of the CMS UI: its
 * button, popover, swatches and palette, with React Aria's color area, hue
 * slider and hex field, which Quanta doesn't have. The working color stays in
 * HSB, so a hue survives black and grays. The popover opens in the editor's
 * `<dialog>`, in the top layer, where it can be used.
 */
export function QuantaColorPicker({
  label,
  value,
  onChange,
  palette,
  portalContainer,
  disabled = false,
}: ColorPickerProps) {
  const { t } = useTranslation();
  const [color, setColor] = useState<Color>(() => toHsb(value));

  useEffect(() => {
    if (
      color.toString('hex').toLowerCase() !== value.slice(0, 7).toLowerCase()
    ) {
      setColor(toHsb(value));
    }
    // Only a new value from the editor resets the working color.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const change = (next: Color) => {
    setColor(next.toFormat('hsb'));
    // `#rrggbb`, as the editor's colors are: React Aria writes it in capitals.
    onChange(next.toString('hex').toLowerCase());
  };

  return (
    <AriaColorPicker value={color} onChange={change}>
      <DialogTrigger>
        <Button
          variant="neutral"
          className="image-editor-color-trigger"
          aria-label={`${label}: ${value}`}
          isDisabled={disabled}
        >
          <ColorSwatch className="image-editor-color-trigger__swatch" />
          <span className="image-editor-color-trigger__value">{value}</span>
        </Button>
        <Popover
          placement="bottom start"
          UNSTABLE_portalContainer={portalContainer ?? undefined}
        >
          <Dialog aria-label={label} className="image-editor-color-dialog">
            {palette.length > 0 && (
              <ColorSwatchPicker
                className="image-editor-color-palette"
                aria-label={t('imageEditor.colorPicker.palette')}
              >
                {palette.map((hex) => (
                  <ColorSwatchPickerItem key={hex} color={hex} />
                ))}
              </ColorSwatchPicker>
            )}
            <ColorArea
              className="image-editor-color-area"
              colorSpace="hsb"
              xChannel="saturation"
              yChannel="brightness"
              aria-label={label}
            >
              <ColorThumb className="image-editor-color-thumb" />
            </ColorArea>
            <ColorSlider
              className="image-editor-color-slider"
              colorSpace="hsb"
              channel="hue"
              aria-label={t('imageEditor.colorPicker.hue')}
            >
              <SliderTrack className="image-editor-color-slider__track">
                <ColorThumb className="image-editor-color-thumb" />
              </SliderTrack>
            </ColorSlider>
            <ColorField
              className="image-editor-color-field"
              onKeyDown={(event) => {
                if (event.key === 'Enter') event.currentTarget.blur();
              }}
            >
              <Label>{t('imageEditor.colorPicker.hex')}</Label>
              <Input />
            </ColorField>
          </Dialog>
        </Popover>
      </DialogTrigger>
    </AriaColorPicker>
  );
}
