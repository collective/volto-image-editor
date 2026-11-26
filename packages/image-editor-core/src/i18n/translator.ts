import { createContext, useContext } from 'react';
import type { Message } from './messages';

export type Catalog = Record<string, string>;
export type Values = Record<string, string | number>;
export type Translate = (message: Message, values?: Values) => string;

const format = (text: string, values?: Values) =>
  values
    ? text.replace(/\{(\w+)\}/g, (match, name: string) =>
        name in values ? String(values[name]) : match,
      )
    : text;

/** Translates from a catalog, falling back to the English text. */
export function createTranslator(catalog: Catalog = {}): Translate {
  return (message, values) =>
    format(catalog[message.id] || message.defaultMessage, values);
}

/** The catalogs, each loaded only for the language in use. */
const loaders: Record<string, () => Promise<{ default: Catalog }>> = {
  pt_BR: () => import('./locales/pt_BR.json'),
  es: () => import('./locales/es.json'),
  de: () => import('./locales/de.json'),
  ca: () => import('./locales/ca.json'),
};

/** The catalog of a language such as `pt-br`, `pt_BR` or `es-ES`. */
export function catalogFor(locale?: string | null): string | null {
  if (!locale) return null;
  const [language, region] = locale.replace('_', '-').toLowerCase().split('-');
  if (language === 'pt') return 'pt_BR';
  const exact = region ? `${language}_${region.toUpperCase()}` : language;
  if (exact in loaders) return exact;
  return language in loaders ? language : null;
}

export async function loadCatalog(locale?: string | null): Promise<Catalog> {
  const name = catalogFor(locale);
  if (!name) return {};
  try {
    return (await loaders[name]()).default;
  } catch {
    return {};
  }
}

export const TranslateContext = createContext<Translate>(createTranslator());

export const useTranslate = () => useContext(TranslateContext);
