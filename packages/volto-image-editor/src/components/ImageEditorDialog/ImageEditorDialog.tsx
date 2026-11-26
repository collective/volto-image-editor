import { useEffect, useMemo, useState } from 'react';
import { useIntl } from 'react-intl';
import loadable from '@loadable/component';
import config from '@plone/volto/registry';
import {
  ColorPicker,
  ImageEditor,
  embedSources,
  isDesign,
} from '@plone-collective/image-editor-core';
import type {
  ColorPickerProps,
  Design,
  EditorSettingsInput,
} from '@plone-collective/image-editor-core';
import {
  editorServices,
  fetchServerSettings,
  isDesignAsset,
  resolveUrl,
  toEditorSettings,
} from '../../helpers/backend';
import type { ServerSettings } from '../../helpers/backend';
import '@plone-collective/image-editor-core/styles.css';

/** A file value, as plone.restapi sends and receives it. */
export interface FileValue {
  download?: string;
  filename?: string;
  'content-type'?: string;
  data?: string;
  encoding?: string;
}

export interface ImageEditorDialogProps {
  value: FileValue;
  /** The layers saved with the image, when the field keeps them. */
  design?: unknown;
  /** Whether to give back the design, for the field that keeps it. */
  keepDesign: boolean;
  /** The content the form belongs to, for the services of the backend. */
  contextPath: string;
  onSave: (value: FileValue, design: Design | null) => void;
  onClose: () => void;
}

const EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

/**
 * Plone's color picker, loaded the first time a color is shown: crops and
 * adjustments never need it. Until then, the editor's own picker stands in.
 */
const LazyPloneColorPicker = loadable(
  () =>
    import(
      /* webpackChunkName: "ImageEditorColorPicker" */ './PloneColorPicker'
    ),
);

function VoltoColorPicker(props: ColorPickerProps) {
  return (
    <LazyPloneColorPicker {...props} fallback={<ColorPicker {...props} />} />
  );
}

const EDITOR_COMPONENTS = { ColorPicker: VoltoColorPicker };

/** The file name with the extension of the format it is saved in. */
export function savedFilename(
  filename: string | undefined,
  contentType: string,
) {
  const extension = EXTENSIONS[contentType] ?? 'png';
  const base = (filename ?? 'image').replace(/\.[^./]+$/, '') || 'image';
  return `${base}.${extension}`;
}

const sourceOf = (value: FileValue) =>
  value.data
    ? `data:${value['content-type']};base64,${value.data}`
    : value.download
      ? resolveUrl(value.download)
      : null;

/**
 * The editor, with the settings and services of the site. It is loaded
 * only when an editor opens it, so it costs nothing to the other pages.
 */
export default function ImageEditorDialog({
  value,
  design,
  keepDesign,
  contextPath,
  onSave,
  onClose,
}: ImageEditorDialogProps) {
  const intl = useIntl();
  const [server, setServer] = useState<ServerSettings | null | undefined>(
    undefined,
  );

  useEffect(() => {
    let active = true;
    fetchServerSettings().then((found) => active && setServer(found));
    return () => {
      active = false;
    };
  }, []);

  const settings = useMemo<EditorSettingsInput>(
    () => ({
      ...(config.settings.imageEditor as EditorSettingsInput | undefined),
      ...toEditorSettings(server ?? null),
    }),
    [server],
  );
  const services = useMemo(
    () => editorServices(server ?? null, contextPath),
    [server, contextPath],
  );

  if (server === undefined) return null;
  const savedDesign = keepDesign && isDesign(design) ? design : null;
  return (
    <ImageEditor
      design={savedDesign}
      src={savedDesign ? null : sourceOf(value)}
      sourceType={value['content-type']}
      title={value.filename}
      locale={intl.locale}
      settings={settings}
      services={services}
      components={EDITOR_COMPONENTS}
      onCancel={onClose}
      onSave={async (result) => {
        const match = /^data:([^;,]+);base64,(.*)$/.exec(result.dataUrl);
        if (!match) throw new Error('The editor gave no image.');
        const next: FileValue = {
          data: match[2],
          encoding: 'base64',
          'content-type': match[1],
          filename: savedFilename(value.filename, match[1]),
        };
        // The image is replaced: the design keeps its own copy of what it
        // shows, except the assets the server already has.
        const kept = keepDesign
          ? await embedSources(result.design, {
              keep: isDesignAsset,
              resolveUrl,
            })
          : null;
        onSave(next, kept);
      }}
    />
  );
}
