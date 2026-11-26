/**
 * The file widget of Volto, with an image editor for images.
 */
import { useMemo, useState } from 'react';
import { Button, Dimmer } from 'semantic-ui-react';
import { defineMessages, useIntl } from 'react-intl';
import { useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';
import loadable from '@loadable/component';
import { toast } from 'react-toastify';
import deleteSVG from '@plone/volto/icons/delete.svg';
import editingSVG from '@plone/volto/icons/editing.svg';
import Icon from '@plone/volto/components/theme/Icon/Icon';
import Image from '@plone/volto/components/theme/Image/Image';
import Toast from '@plone/volto/components/manage/Toast/Toast';
import UniversalLink from '@plone/volto/components/manage/UniversalLink/UniversalLink';
import FormFieldWrapper from '@plone/volto/components/manage/Widgets/FormFieldWrapper';
import { validateFileUploadSize } from '@plone/volto/helpers/FormValidation/FormValidation';
import { getBaseUrl } from '@plone/volto/helpers/Url/Url';
import type { Design } from '@plone-collective/image-editor-core';
import type { FileValue } from '../ImageEditorDialog/ImageEditorDialog';
import './FileWidget.css';

const Dropzone = loadable(() => import('react-dropzone'));
const ImageEditorDialog = loadable(
  () =>
    import(
      /* webpackChunkName: "ImageEditor" */ '../ImageEditorDialog/ImageEditorDialog'
    ),
);

/** The images the editor opens; others (SVG) only get uploaded. */
export const EDITABLE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
];
const IMAGE_TYPES = [...EDITABLE_TYPES, 'image/svg+xml'];

/** The field of the image whose layers `collective.imageeditor` keeps. */
export const DESIGN_FIELD = 'image_design';
const DESIGN_OF = 'image';

const messages = defineMessages({
  releaseDrag: {
    id: 'Drop files here ...',
    defaultMessage: 'Drop files here ...',
  },
  editFile: {
    id: 'Drop file here to replace the existing file',
    defaultMessage: 'Drop file here to replace the existing file',
  },
  fileDrag: {
    id: 'Drop file here to upload a new file',
    defaultMessage: 'Drop file here to upload a new file',
  },
  replaceFile: {
    id: 'Replace existing file',
    defaultMessage: 'Replace existing file',
  },
  addNewFile: { id: 'Choose a file', defaultMessage: 'Choose a file' },
  editImage: { id: 'Edit image', defaultMessage: 'Edit image' },
  deleteFile: {
    id: 'Delete the file {filename}',
    defaultMessage: 'Delete the file {filename}',
  },
  maxSizeError: {
    id: 'The file you uploaded exceeded the maximum allowed size of {size} bytes',
    defaultMessage:
      'The file you uploaded exceeded the maximum allowed size of {size} bytes',
  },
  acceptError: {
    id: 'File is not of the accepted type {accept}',
    defaultMessage: 'File is not of the accepted type {accept}',
  },
});

interface FileWidgetProps {
  id: string;
  title?: string;
  value?: FileValue | null;
  onChange: (id: string, value: unknown) => void;
  isDisabled?: boolean;
  size?: number;
  accept?: string | string[];
  formData?: Record<string, unknown>;
  [key: string]: unknown;
}

interface RejectedFile {
  errors: { code: string }[];
}

const readAsDataURL = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

const FileWidget = (props: FileWidgetProps) => {
  const { id, value, onChange, isDisabled, formData } = props;
  const intl = useIntl();
  const location = useLocation();
  const [editing, setEditing] = useState(false);
  const contentType = value?.['content-type'] ?? '';
  const isImage = !!value && IMAGE_TYPES.includes(contentType);
  const editable =
    !!value && EDITABLE_TYPES.includes(contentType) && !isDisabled;
  // The design is kept for the main image, when the form has its field.
  const keepDesign = useSelector(
    (state: any) =>
      id === DESIGN_OF && !!state.schema?.schema?.properties?.[DESIGN_FIELD],
  );

  const imgAttrs = useMemo(() => {
    if (value?.data)
      return {
        src: `data:${value['content-type']};${value.encoding},${value.data}`,
      };
    if (value?.download)
      return {
        item: {
          '@id': value.download.substring(0, value.download.indexOf('/@@')),
          image: value,
        },
      };
    return {};
  }, [value]);

  const setFile = (file: FileValue | null, design: Design | null = null) => {
    onChange(id, file);
    // A new file makes the old layers wrong; an edit brings its own.
    if (keepDesign) onChange(DESIGN_FIELD, design);
  };

  const onDrop = async (files: File[], rejectedFiles: RejectedFile[]) => {
    rejectedFiles.forEach((file) =>
      file.errors.forEach((err) => {
        if (err.code === 'file-too-large')
          toast.error(
            <Toast
              error
              title={intl.formatMessage(messages.maxSizeError, {
                size: props.size,
              })}
            />,
          );
        if (err.code === 'file-invalid-type')
          toast.error(
            <Toast
              error
              title={intl.formatMessage(messages.acceptError, {
                accept: String(props.accept),
              })}
            />,
          );
      }),
    );
    const file = files[0];
    if (!file || !validateFileUploadSize(file, intl.formatMessage)) return;
    const fields = /^data:(.*);(.*),(.*)$/.exec(await readAsDataURL(file));
    if (!fields) return;
    setFile({
      data: fields[3],
      encoding: fields[2],
      'content-type': fields[1],
      filename: file.name,
    });
  };

  return (
    <FormFieldWrapper {...props} className="image-editor-file-widget">
      <Dropzone
        onDrop={onDrop}
        {...(props.size ? { maxSize: props.size } : {})}
        {...(props.accept ? { accept: props.accept } : {})}
        disabled={isDisabled}
      >
        {({ getRootProps, getInputProps, isDragActive }: any) => (
          <div
            className="file-widget-dropzone"
            {...getRootProps({
              // It is focusable and opens the file chooser: a button, not
              // the "presentation" react-dropzone gives it.
              role: 'button',
              'aria-label': intl.formatMessage(
                value ? messages.editFile : messages.fileDrag,
              ),
            })}
          >
            {isDragActive && <Dimmer active />}
            {isImage ? (
              <Image
                className="image-preview small ui image"
                id={`field-${id}-image`}
                alt=""
                {...imgAttrs}
              />
            ) : (
              <div className="dropzone-placeholder">
                <p className="dropzone-text">
                  {intl.formatMessage(
                    isDragActive
                      ? messages.releaseDrag
                      : value
                        ? messages.editFile
                        : messages.fileDrag,
                  )}
                </p>
              </div>
            )}
            <span className="label-file-widget-input" aria-hidden="true">
              {intl.formatMessage(
                value ? messages.replaceFile : messages.addNewFile,
              )}
            </span>
            <input
              {...getInputProps({ type: 'file', style: { display: 'none' } })}
              id={`field-${id}`}
              name={id}
              type="file"
              disabled={isDisabled}
            />
          </div>
        )}
      </Dropzone>
      <div className="field-file-name">
        {value?.download ? (
          <UniversalLink href={value.download} download>
            {value.filename}
          </UniversalLink>
        ) : (
          value && <span>{value.filename}</span>
        )}
        {editable && (
          <Button
            type="button"
            basic
            className="image-editor-open"
            aria-haspopup="dialog"
            onClick={() => setEditing(true)}
          >
            <Icon name={editingSVG} size="20px" ariaHidden />
            {intl.formatMessage(messages.editImage)}
          </Button>
        )}
        {value && (
          <Button
            type="button"
            icon
            basic
            className="delete-button"
            aria-label={intl.formatMessage(messages.deleteFile, {
              filename: value.filename ?? '',
            })}
            disabled={isDisabled}
            onClick={() => setFile(null)}
          >
            <Icon name={deleteSVG} size="20px" ariaHidden />
          </Button>
        )}
      </div>
      {editing && value && (
        <ImageEditorDialog
          value={value}
          design={formData?.[DESIGN_FIELD]}
          keepDesign={keepDesign}
          contextPath={getBaseUrl(location.pathname)}
          onClose={() => setEditing(false)}
          onSave={(file: FileValue, design: Design | null) => {
            setEditing(false);
            setFile(file, design);
          }}
        />
      )}
    </FormFieldWrapper>
  );
};

export default FileWidget;
