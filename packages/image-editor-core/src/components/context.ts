import { createContext, useContext } from 'react';
import type { ComponentType } from 'react';

/** What a host color picker gets. */
export interface ColorPickerProps {
  /** The accessible name of the picker. */
  label: string;
  /** `#rrggbb`. */
  value: string;
  onChange: (value: string) => void;
  /** Colors to offer first, such as the site's palette. */
  palette: string[];
  /** The editor's dialog: popovers must open in it to be usable. */
  portalContainer: HTMLElement | null;
  disabled?: boolean;
}

/** Parts of the editor a host can replace with its own. */
export interface EditorComponents {
  ColorPicker?: ComponentType<ColorPickerProps>;
}

export interface EditorEnvironment {
  components: EditorComponents;
  palette: string[];
  /** The element the editor is rendered in, for popovers. */
  portalContainer: HTMLElement | null;
}

export const EnvironmentContext = createContext<EditorEnvironment>({
  components: {},
  palette: [],
  portalContainer: null,
});

export const useEnvironment = () => useContext(EnvironmentContext);
