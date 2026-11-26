import { useEffect, useId, useState } from 'react';
import type { ReactNode } from 'react';
import { alphaOf, normalizeHex } from '../../render/color';
import { useEnvironment } from '../context';
import { Icon } from '../icons';
import ColorPicker from './ColorPicker';
import type { IconName } from '../icons';

/**
 * The editor's form controls: native elements, each with a visible label or
 * an accessible name, styled by `styles.css`.
 */

export interface ToolButtonProps {
  label: string;
  icon: IconName;
  onClick: () => void;
  disabled?: boolean;
  /** For toggles: whether the option is on. */
  pressed?: boolean;
  variant?: 'primary';
  /** Show the label next to the icon. */
  showLabel?: boolean;
  shortcut?: string;
  expanded?: boolean;
  controls?: string;
}

/** An icon button; its label is its accessible name and its tooltip. */
export function ToolButton({
  label,
  icon,
  onClick,
  disabled = false,
  pressed,
  variant,
  showLabel = false,
  shortcut,
  expanded,
  controls,
}: ToolButtonProps) {
  return (
    <button
      type="button"
      className={[
        'ie-tool',
        variant && `ie-tool-${variant}`,
        showLabel && 'ie-tool-labelled',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label={showLabel ? undefined : label}
      aria-pressed={pressed}
      aria-keyshortcuts={shortcut}
      aria-expanded={expanded}
      aria-controls={controls}
      title={shortcut ? `${label} (${shortcut})` : label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon name={icon} />
      {showLabel && <span>{label}</span>}
    </button>
  );
}

export function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section className="ie-section" aria-labelledby={id}>
      <h3 id={id} className="ie-section-title">
        {title}
      </h3>
      {children}
    </section>
  );
}

export interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
}

/**
 * A number input that lets the editor type freely and changes the value
 * once the text is a number in range.
 */
export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit,
  disabled,
}: NumberFieldProps) {
  const id = useId();
  const rounded = Math.round(value * 100) / 100;
  const [text, setText] = useState(String(rounded));
  useEffect(() => setText(String(rounded)), [rounded]);
  const commit = (raw: string) => {
    setText(raw);
    const parsed = Number(raw);
    if (raw.trim() === '' || Number.isNaN(parsed)) return;
    if (min !== undefined && parsed < min) return;
    if (max !== undefined && parsed > max) return;
    onChange(parsed);
  };
  return (
    <div className="ie-field ie-number">
      <label htmlFor={id}>{label}</label>
      <div className="ie-input-unit">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          value={text}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          onChange={(event) => commit(event.target.value)}
          onBlur={() => setText(String(rounded))}
        />
        {unit && <span aria-hidden="true">{unit}</span>}
      </div>
    </div>
  );
}

export interface SliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  onCommit?: () => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
}

export function Slider({
  label,
  value,
  onChange,
  onCommit,
  min,
  max,
  step = 1,
  unit = '',
  disabled,
}: SliderProps) {
  const id = useId();
  return (
    <div className="ie-field ie-slider">
      <div className="ie-slider-label">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} aria-hidden="true">
          {Math.round(value * 100) / 100}
          {unit}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={`${Math.round(value * 100) / 100}${unit}`}
        onChange={(event) => onChange(Number(event.target.value))}
        onPointerUp={onCommit}
        onKeyUp={onCommit}
        onBlur={onCommit}
      />
    </div>
  );
}

export interface ColorFieldProps {
  label: string;
  value: string | null | undefined;
  onChange: (value: string | null) => void;
  /** Offer "none", for a transparent color. */
  noneLabel?: string;
  disabled?: boolean;
}

/**
 * A color: the host's color picker when it gives one, or the editor's own,
 * and optionally "none". An alpha part of the value is kept.
 */
export function ColorField({
  label,
  value,
  onChange,
  noneLabel,
  disabled,
}: ColorFieldProps) {
  const { components, palette, portalContainer } = useEnvironment();
  const Picker = components.ColorPicker ?? ColorPicker;
  const none = value === null || value === undefined;
  const shown = (value ?? '#000000').slice(0, 7);
  return (
    <fieldset className="ie-field ie-color" disabled={disabled}>
      <legend>{label}</legend>
      <div className="ie-color-inputs">
        {!(none && noneLabel) && (
          <Picker
            label={label}
            value={shown}
            palette={palette}
            portalContainer={portalContainer}
            disabled={disabled}
            onChange={(next) => {
              const hex = normalizeHex(next);
              if (hex) onChange(hex.slice(0, 7) + alphaOf(value));
            }}
          />
        )}
        {noneLabel && (
          <label className="ie-check">
            <input
              type="checkbox"
              checked={none}
              onChange={(event) =>
                onChange(event.target.checked ? null : palette[0] ?? '#000000')
              }
            />
            {noneLabel}
          </label>
        )}
      </div>
    </fieldset>
  );
}

export interface ChoiceOption<T extends string> {
  value: T;
  label: string;
  icon?: IconName;
}

/** A row of radio buttons drawn as a segmented control. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  iconsOnly = false,
}: {
  label: string;
  value: T;
  options: ChoiceOption<T>[];
  onChange: (value: T) => void;
  iconsOnly?: boolean;
}) {
  const name = useId();
  return (
    <fieldset className="ie-field ie-segmented">
      <legend>{label}</legend>
      <div className="ie-segments">
        {options.map((option) => (
          <label key={option.value} className="ie-segment" title={option.label}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span className="ie-segment-face">
              {option.icon && <Icon name={option.icon} size={20} />}
              <span
                className={
                  iconsOnly && option.icon ? 'ie-visually-hidden' : undefined
                }
              >
                {option.label}
              </span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <div className="ie-field">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function TextField({
  label,
  value,
  onChange,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
}) {
  const id = useId();
  return (
    <div className="ie-field">
      <label htmlFor={id}>{label}</label>
      {multiline ? (
        <textarea
          id={id}
          value={value}
          rows={3}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input
          id={id}
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </div>
  );
}

/** A checkbox drawn as a toggle button with an icon. */
export function ToggleIcon({
  label,
  icon,
  checked,
  onChange,
}: {
  label: string;
  icon: IconName;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <ToolButton
      label={label}
      icon={icon}
      pressed={checked}
      onClick={() => onChange(!checked)}
    />
  );
}
