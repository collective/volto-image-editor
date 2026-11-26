import { useEffect, useId, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { hexToHsv, hsvToHex, normalizeHex } from '../../render/color';
import type { HSV } from '../../render/color';
import messages from '../../i18n/messages';
import { useTranslate } from '../../i18n/translator';
import type { ColorPickerProps } from '../context';

/**
 * The editor's own color picker: a swatch that opens a popover with the
 * palette, a saturation and brightness area, a hue slider and the hex code.
 * It does not use the browser's color input, whose dialog does not work in
 * every browser over a modal dialog. Hosts may replace it.
 */
export default function ColorPicker({
  label,
  value,
  onChange,
  palette,
  disabled = false,
}: ColorPickerProps) {
  const t = useTranslate();
  const popoverId = useId();
  const hexId = useId();
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const area = useRef<HTMLDivElement>(null);
  // HSV is kept apart from the hex value, so a hue survives black or gray.
  const [hsv, setHsv] = useState<HSV>(() => hexToHsv(value));
  const [hex, setHex] = useState(value);
  useEffect(() => {
    setHex(value);
    if (hsvToHex(hsv) !== value.slice(0, 7)) setHsv(hexToHsv(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => {
    if (!open) return undefined;
    wrapper.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    const close = (event: PointerEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  const choose = (next: HSV) => {
    setHsv(next);
    onChange(hsvToHex(next));
  };

  const pick = (event: ReactPointerEvent<HTMLDivElement>) => {
    const box = area.current?.getBoundingClientRect();
    if (!box) return;
    const s = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
    const v =
      1 - Math.min(1, Math.max(0, (event.clientY - box.top) / box.height));
    choose({ ...hsv, s, v });
  };

  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };

  return (
    <div className="ie-colorpicker" ref={wrapper}>
      <button
        ref={trigger}
        type="button"
        className="ie-colorpicker-trigger"
        aria-label={`${label}: ${value}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? popoverId : undefined}
        disabled={disabled}
        onClick={() => setOpen(!open)}
      >
        <span className="ie-swatch" style={{ background: value }} />
        <span className="ie-colorpicker-value">{value}</span>
      </button>
      {open && (
        // Escape closes the color picker popover without closing the outer dialog.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
        <div
          id={popoverId}
          className="ie-colorpicker-popover"
          role="dialog"
          aria-label={label}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              close();
            }
          }}
        >
          {palette.length > 0 && (
            <div
              className="ie-palette"
              role="group"
              aria-label={t(messages.palette)}
            >
              {palette.map((color, index) => (
                <button
                  key={color}
                  type="button"
                  className="ie-palette-swatch"
                  style={{ background: color }}
                  aria-label={color}
                  title={color}
                  aria-pressed={color === value}
                  data-autofocus={index === 0 ? '' : undefined}
                  onClick={() => {
                    setHsv(hexToHsv(color));
                    onChange(color);
                  }}
                />
              ))}
            </div>
          )}
          {/* The area is for the pointer; its two sliders, inside it, are
              for the keyboard and screen readers. */}
          <div
            ref={area}
            className="ie-color-area"
            style={{
              background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${hsvToHex({ h: hsv.h, s: 1, v: 1 })})`,
            }}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              pick(event);
            }}
            onPointerMove={(event) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId))
                pick(event);
            }}
          >
            <span
              className="ie-color-thumb"
              style={{
                left: `${hsv.s * 100}%`,
                top: `${(1 - hsv.v) * 100}%`,
                background: hsvToHex(hsv),
              }}
            />
            <input
              type="range"
              className="ie-visually-hidden"
              aria-label={t(messages.saturation)}
              min={0}
              max={100}
              value={Math.round(hsv.s * 100)}
              onChange={(event) =>
                choose({ ...hsv, s: Number(event.target.value) / 100 })
              }
            />
            <input
              type="range"
              className="ie-visually-hidden"
              aria-label={t(messages.brightness)}
              min={0}
              max={100}
              value={Math.round(hsv.v * 100)}
              onChange={(event) =>
                choose({ ...hsv, v: Number(event.target.value) / 100 })
              }
            />
          </div>
          <input
            type="range"
            className="ie-hue"
            aria-label={t(messages.hue)}
            min={0}
            max={359}
            value={Math.round(hsv.h)}
            data-autofocus={palette.length ? undefined : ''}
            onChange={(event) =>
              choose({ ...hsv, h: Number(event.target.value) })
            }
          />
          <div className="ie-field ie-colorpicker-hex">
            <label htmlFor={hexId}>{t(messages.hex)}</label>
            <input
              id={hexId}
              type="text"
              value={hex}
              spellCheck={false}
              autoComplete="off"
              onChange={(event) => {
                setHex(event.target.value);
                const next = normalizeHex(event.target.value);
                if (next) {
                  setHsv(hexToHsv(next));
                  onChange(next);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  close();
                }
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
