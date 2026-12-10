import { useEffect, useMemo, useState } from 'react';
import config from '@plone/registry';
import {
  ImageEditor,
  embedSources,
  isDesign,
} from '@plone-collective/image-editor-core';
import type {
  Design,
  EditorSettings,
} from '@plone-collective/image-editor-core';
import type { FileValue } from '@plone/cmsui/components/FileWidget/FileWidget';
import {
  editorServices,
  fetchServerSettings,
  isDesignAsset,
  resolveUrl,
  toEditorSettings,
} from '../../helpers/backend';
import type { ServerSettings } from '../../helpers/backend';
import '@plone-collective/image-editor-core/styles.css';
// After the core's stylesheet, to give the editor Quanta's colors.
import '../../styles/editor.css';
import { QuantaColorPicker } from './QuantaColorPicker';

/** The parts of the editor in Quanta, the design system of the CMS UI. */
const EDITOR_COMPONENTS = { ColorPicker: QuantaColorPicker };

export interface ImageEditorDialogProps {
  value: FileValue;
  /** The layers saved with the image, when the form keeps them. */
  design?: unknown;
  /** Whether to give back the design, for the field that keeps it. */
  keepDesign: boolean;
  /** The content the form is about, for the services of the backend. */
  contextPath: string;
  /** The language of the interface. */
  locale?: string;
  onSave: (value: FileValue, design: Design | null) => void;
  onClose: () => void;
}

const EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

/** The file name with the extension of the format it is saved in. */
export function savedFilename(
  filename: string | undefined,
  contentType: string,
) {
  const extension = EXTENSIONS[contentType] ?? 'png';
  const base = (filename ?? 'image').replace(/\.[^./]+$/, '') || 'image';
  return `${base}.${extension}`;
}

/** The size, in bytes, of base64 data. */
export function base64Size(data: string) {
  const padding = data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0;
  return Math.floor((data.length * 3) / 4) - padding;
}

/** The file value of an image the editor gives back as a data URL. */
export function fileFromDataUrl(
  dataUrl: string,
  filename: string | undefined,
): FileValue {
  const match = /^data:([^;,]+);base64,(.*)$/.exec(dataUrl);
  if (!match) throw new Error('The editor gave no image.');
  return {
    data: match[2],
    encoding: 'base64',
    'content-type': match[1],
    filename: savedFilename(filename, match[1]),
    size: base64Size(match[2]),
  };
}

const sourceOf = (value: FileValue) =>
  value.data
    ? `data:${value['content-type']};base64,${value.data}`
    : (value.download ?? null);

/**
 * The editor, with the settings and services of the site. It is loaded
 * only when an editor opens it, so it costs nothing to the other pages.
 */
export default function ImageEditorDialog({
  value,
  design,
  keepDesign,
  contextPath,
  locale,
  onSave,
  onClose,
}: ImageEditorDialogProps) {
  const [server, setServer] = useState<ServerSettings | null | undefined>(
    undefined,
  );

  useEffect(() => {
    let active = true;
    fetchServerSettings().then((found) => {
      if (active) setServer(found);
    });
    return () => {
      active = false;
    };
  }, []);

  const settings = useMemo<Partial<EditorSettings>>(
    () => ({
      ...config.settings.imageEditor,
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
      locale={locale}
      settings={settings}
      services={services}
      components={EDITOR_COMPONENTS}
      onCancel={onClose}
      onSave={async (result) => {
        const next = fileFromDataUrl(result.dataUrl, value.filename);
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
