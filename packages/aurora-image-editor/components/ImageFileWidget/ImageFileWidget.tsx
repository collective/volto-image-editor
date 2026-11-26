/**
 * The CMS UI's file widget, with an image editor for images.
 */
import { lazy, Suspense, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@plone/quanta';
import { useOptionalFormContext } from '@plone/helpers';
import { useTranslation } from 'react-i18next';
import {
  FileWidget,
  type FileValue,
  type FileWidgetProps,
} from '@plone/cmsui/components/FileWidget/FileWidget';
import { useWidgetContext } from '@plone/cmsui/components/Form/WidgetContext';
import type { Design } from '@plone-collective/image-editor-core';
import {
  DESIGN_FIELD,
  DESIGN_OF,
  hasDesignField,
} from '../../helpers/designField';

// The editor and its styles load when an editor opens it, not before.
const ImageEditorDialog = lazy(
  () => import('../ImageEditorDialog/ImageEditorDialog'),
);

/** The images the editor opens; others (SVG) only get uploaded. */
export const EDITABLE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
];

/** Whether the editor can open a file value. */
export const isEditable = (file: FileValue | null | undefined) =>
  !!file &&
  EDITABLE_TYPES.includes(file['content-type'] ?? '') &&
  !!(file.data || file.download);

export function ImageFileWidget(props: FileWidgetProps) {
  const { name, value, onChange, disabled, readOnly } = props;
  const { t, i18n } = useTranslation();
  const form = useOptionalFormContext();
  const { path } = useWidgetContext();
  const file = value && typeof value === 'object' ? value : null;
  const editable = isEditable(file) && !disabled && !readOnly;
  // What the editor starts from, read when it opens: whether the form keeps
  // the layers of this image (the main image, when the form has their
  // field), and the layers it keeps.
  const [session, setSession] = useState<{
    keepDesign: boolean;
    design: unknown;
  } | null>(null);

  const keepsDesign = () => name === DESIGN_OF && hasDesignField(form);

  const open = () => {
    const keepDesign = keepsDesign();
    setSession({
      keepDesign,
      design: keepDesign ? form?.getFieldValue(DESIGN_FIELD) : null,
    });
  };

  const setFile = (next: FileValue | null, design: Design | null = null) => {
    onChange(next);
    // A new file makes the old layers wrong; an edit brings its own.
    if (form && keepsDesign()) form.setFieldValue(DESIGN_FIELD, design);
  };

  return (
    <div className="image-editor-file-widget">
      <FileWidget {...props} onChange={(next) => setFile(next)} />
      {editable && (
        <div className="image-editor-file-widget__actions">
          <Button
            type="button"
            variant="neutral"
            accent
            aria-haspopup="dialog"
            onPress={open}
          >
            {t('imageEditor.edit')}
          </Button>
        </div>
      )}
      {session &&
        file &&
        // Outside the content form: the editor has forms of its own.
        createPortal(
          <Suspense fallback={null}>
            <ImageEditorDialog
              value={file}
              design={session.design}
              keepDesign={session.keepDesign}
              contextPath={path}
              locale={i18n.language}
              onClose={() => setSession(null)}
              onSave={(next, design) => {
                setSession(null);
                setFile(next, design);
              }}
            />
          </Suspense>,
          document.body,
        )}
    </div>
  );
}

ImageFileWidget.displayName = 'ImageFileWidget';
