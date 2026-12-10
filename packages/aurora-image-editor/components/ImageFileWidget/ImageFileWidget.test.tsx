// The CMS UI's messages are not loaded here: its controls go by their keys.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createFormStore, FormProvider, type FormApi } from '@plone/helpers';
import { WidgetContextProvider } from '@plone/cmsui/components/Form/WidgetContext';
import type {
  FileValue,
  FileWidgetProps,
} from '@plone/cmsui/components/FileWidget/FileWidget';
import { DesignWidget } from '../DesignWidget/DesignWidget';
import { ImageFileWidget } from './ImageFileWidget';
import type { ImageEditorDialogProps } from '../ImageEditorDialog/ImageEditorDialog';
import type { Design } from '@plone-collective/image-editor-core';

// The schema of an Image's `image` field, as far as the widget reads it.
const IMAGE_SCHEMA = { factory: 'Image' } as FileWidgetProps['schema'];

const dialogProps = vi.fn();

// The layers the stand-in editor saves.
const SAVED_DESIGN: Design = {
  version: 1,
  width: 1,
  height: 1,
  layers: [
    {
      id: 'l1',
      type: 'shape',
      shape: 'rectangle',
      x: 0,
      y: 0,
      width: 1,
      height: 1,
    },
  ],
};

// The editor itself: a stand-in that saves at once.
vi.mock('../ImageEditorDialog/ImageEditorDialog', () => ({
  default: (props: ImageEditorDialogProps) => {
    dialogProps(props);
    return (
      <button
        type="button"
        onClick={() =>
          props.onSave(
            {
              data: 'BB==',
              encoding: 'base64',
              'content-type': 'image/png',
              filename: 'photo.png',
            },
            SAVED_DESIGN,
          )
        }
      >
        Save the edit
      </button>
    );
  },
}));

const PHOTO: FileValue = {
  'content-type': 'image/jpeg',
  download: '/news/photo/@@images/image-400-abc.jpeg',
  filename: 'photo.jpg',
  size: 1000,
};

type Values = Record<string, unknown>;

function renderWidget({
  name = 'image',
  values,
  value = PHOTO,
  disabled,
}: {
  name?: string;
  values: Values;
  value?: FileValue | null;
  disabled?: boolean;
}) {
  const form: FormApi<Values> = createFormStore<Values>({
    initialValues: { [name]: value, ...values },
  });
  const onChange = vi.fn((next) => form.setFieldValue(name, next));
  render(
    <FormProvider form={form}>
      <WidgetContextProvider mode="edit" path="/news/photo">
        <ImageFileWidget
          name={name}
          label="Image"
          value={value}
          onChange={onChange}
          disabled={disabled}
          schema={IMAGE_SCHEMA}
        />
      </WidgetContextProvider>
    </FormProvider>,
  );
  return { form, onChange };
}

describe('ImageFileWidget', () => {
  it('shows the file widget with an edit button for an image', () => {
    renderWidget({ values: {} });
    expect(screen.getByLabelText('Image')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit image' })).toHaveAttribute(
      'aria-haspopup',
      'dialog',
    );
  });

  it('does not offer to edit an SVG, an empty field or a disabled one', () => {
    renderWidget({
      values: {},
      value: { ...PHOTO, 'content-type': 'image/svg+xml' },
    });
    expect(screen.queryByRole('button', { name: 'Edit image' })).toBeNull();
  });

  it('does not offer to edit when disabled', () => {
    renderWidget({ values: {}, disabled: true });
    expect(screen.queryByRole('button', { name: 'Edit image' })).toBeNull();
  });

  it('saves the edited image and its layers', async () => {
    const saved = { version: 1, width: 2, height: 2, layers: [] };
    const { form, onChange } = renderWidget({
      values: { image_design: saved },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Edit image' }));
    const save = await screen.findByRole('button', { name: 'Save the edit' });
    expect(dialogProps).toHaveBeenLastCalledWith(
      expect.objectContaining({
        value: PHOTO,
        design: saved,
        keepDesign: true,
        contextPath: '/news/photo',
        locale: 'en',
      }),
    );
    act(() => save.click());
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ data: 'BB==', filename: 'photo.png' }),
    );
    expect(form.getValues().image_design).toEqual(SAVED_DESIGN);
    expect(screen.queryByRole('button', { name: 'Save the edit' })).toBeNull();
  });

  it('forgets the layers when the file is removed', () => {
    const { form, onChange } = renderWidget({
      values: { image_design: { version: 1, layers: [] } },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'cmsui.widgets.file.remove' }),
    );
    expect(onChange).toHaveBeenCalledWith(null);
    expect(form.getValues().image_design).toBeNull();
  });

  it('leaves forms without the design field alone', async () => {
    const { form } = renderWidget({ values: {} });
    fireEvent.click(screen.getByRole('button', { name: 'Edit image' }));
    const save = await screen.findByRole('button', { name: 'Save the edit' });
    expect(dialogProps).toHaveBeenLastCalledWith(
      expect.objectContaining({ keepDesign: false, design: null }),
    );
    act(() => save.click());
    expect('image_design' in form.getValues()).toBe(false);
  });

  it('keeps the layers of a new item, whose form shows the design field', async () => {
    const form = createFormStore<Values>({ initialValues: { title: '' } });
    const onChange = vi.fn();
    render(
      <FormProvider form={form}>
        <ImageFileWidget
          name="image"
          label="Image"
          value={{ ...PHOTO, download: undefined, data: 'AA==' }}
          onChange={onChange}
          schema={IMAGE_SCHEMA}
        />
        <DesignWidget name="image_design" value={null} onChange={vi.fn()} />
      </FormProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Edit image' }));
    const save = await screen.findByRole('button', { name: 'Save the edit' });
    expect(dialogProps).toHaveBeenLastCalledWith(
      expect.objectContaining({ keepDesign: true, contextPath: '/' }),
    );
    act(() => save.click());
    expect(form.getValues().image_design).toMatchObject({
      layers: [{ id: 'l1' }],
    });
  });

  it('does not keep layers for other image fields', () => {
    const { form } = renderWidget({
      name: 'preview_image',
      values: { image_design: { version: 1, layers: [] } },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'cmsui.widgets.file.remove' }),
    );
    expect(form.getValues().image_design).toEqual({ version: 1, layers: [] });
  });
});
