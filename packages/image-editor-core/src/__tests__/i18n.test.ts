import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import messages from '../i18n/messages';
import { catalogFor, createTranslator, loadCatalog } from '../i18n/translator';

const localesDir = join(__dirname, '..', 'i18n', 'locales');
const ids = Object.values(messages).map((message) => message.id);
const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

describe('translations', () => {
  it('finds the catalog of a language', () => {
    expect(catalogFor('pt-br')).toBe('pt_BR');
    expect(catalogFor('pt_BR')).toBe('pt_BR');
    expect(catalogFor('es-ES')).toBe('es');
    expect(catalogFor('en')).toBeNull();
    expect(catalogFor(undefined)).toBeNull();
  });

  it('translates with values and falls back to English', () => {
    const t = createTranslator({ zoomLevel: 'Zoom em {percent}%' });
    expect(t(messages.zoomLevel, { percent: 50 })).toBe('Zoom em 50%');
    expect(t(messages.undo)).toBe('Undo');
  });

  it('loads a catalog, and nothing for English', async () => {
    expect((await loadCatalog('pt-br')).undo).toBeTruthy();
    expect(await loadCatalog('en')).toEqual({});
  });

  it.each(readdirSync(localesDir))(
    '%s translates every message, with its values',
    (file) => {
      const catalog = JSON.parse(
        readFileSync(join(localesDir, file), 'utf-8'),
      ) as Record<string, string>;
      expect(Object.keys(catalog).sort()).toEqual([...ids].sort());
      for (const message of Object.values(messages))
        expect(placeholders(catalog[message.id]), message.id).toEqual(
          placeholders(message.defaultMessage),
        );
    },
  );
});
