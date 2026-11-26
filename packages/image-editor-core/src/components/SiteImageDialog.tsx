import { useEffect, useId, useState } from 'react';
import type { EditorServices, ImageSearchResult } from '../model/types';
import messages from '../i18n/messages';
import { useTranslate } from '../i18n/translator';
import { ToolButton } from './controls/controls';
import ModalDialog from './ModalDialog';

export interface SiteImageDialogProps {
  searchImages: NonNullable<EditorServices['searchImages']>;
  resolveUrl: (src: string) => string;
  onPick: (result: ImageSearchResult) => void;
  onClose: () => void;
}

/** Finds images of the site, to add one as a layer. */
export default function SiteImageDialog({
  searchImages,
  resolveUrl,
  onPick,
  onClose,
}: SiteImageDialogProps) {
  const t = useTranslate();
  const titleId = useId();
  const inputId = useId();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ImageSearchResult[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
      searchImages(query.trim(), controller.signal)
        .then((found) => setResults(found))
        .catch((reason: Error) => {
          if (reason.name !== 'AbortError') setError(reason.message);
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, searchImages]);

  const status = loading
    ? t(messages.searching)
    : error
      ? error
      : results && !results.length
        ? t(messages.noResults)
        : results
          ? t(messages.resultsCount, { count: results.length })
          : '';

  return (
    <ModalDialog
      className="ie-modal ie-site-images"
      labelledBy={titleId}
      onCancel={onClose}
    >
      <div className="ie-modal-header">
        <h2 id={titleId}>{t(messages.siteImages)}</h2>
        <ToolButton label={t(messages.close)} icon="close" onClick={onClose} />
      </div>
      {/* Not a form: the editor may be inside the host's form. */}
      <div role="search" className="ie-search">
        <label htmlFor={inputId}>{t(messages.searchImages)}</label>
        <input
          id={inputId}
          type="search"
          value={query}
          autoComplete="off"
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <p className="ie-muted" role="status">
        {status}
      </p>
      {results && results.length > 0 && (
        <ul className="ie-results">
          {results.map((result) => (
            <li key={result.id}>
              <button type="button" onClick={() => onPick(result)}>
                <img
                  src={resolveUrl(result.thumbnail ?? result.url)}
                  alt=""
                  loading="lazy"
                />
                <span>{result.title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </ModalDialog>
  );
}
