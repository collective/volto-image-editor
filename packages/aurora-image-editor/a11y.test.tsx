import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { createFormStore, FormProvider } from '@plone/helpers';
import { WidgetContextProvider } from '@plone/cmsui/components/Form/WidgetContext';
import type {
  FileValue,
  FileWidgetProps,
} from '@plone/cmsui/components/FileWidget/FileWidget';
import { DesignWidget } from './components/DesignWidget/DesignWidget';
import { ImageFileWidget } from './components/ImageFileWidget/ImageFileWidget';

// The schema of an Image's `image` field, as far as the widget reads it.
const IMAGE_SCHEMA = { factory: 'Image' } as FileWidgetProps['schema'];

const PHOTO: FileValue = {
  'content-type': 'image/jpeg',
  download: '/news/photo/@@images/image-400-abc.jpeg',
  filename: 'photo.jpg',
  size: 1000,
};

const DESIGN = {
  version: 1,
  width: 10,
  height: 10,
  layers: [{ id: 'l1' }, { id: 'l2' }],
};

function renderImageWidget(value: FileValue | null) {
  const form = createFormStore<Record<string, unknown>>({
    initialValues: { image: value, image_design: DESIGN },
  });
  return render(
    <FormProvider form={form}>
      <WidgetContextProvider mode="edit" path="/news/photo">
        <ImageFileWidget
          name="image"
          label="Image"
          value={value}
          onChange={vi.fn()}
          schema={IMAGE_SCHEMA}
        />
        <DesignWidget
          name="image_design"
          label="Image design"
          value={DESIGN}
          onChange={vi.fn()}
        />
      </WidgetContextProvider>
    </FormProvider>,
  );
}

describe('accessibility', () => {
  it('has no violations in the image field with its edit button and layers', async () => {
    const { container } = renderImageWidget(PHOTO);
    expect(screen.getByRole('button', { name: 'Edit image' })).toBeEnabled();
    expect(
      screen.getByRole('button', { name: 'Forget the layers' }),
    ).toBeInTheDocument();
    expect((await axe(container)).violations).toEqual([]);
  });

  it('has no violations in the empty image field', async () => {
    const { container } = renderImageWidget(null);
    expect((await axe(container)).violations).toEqual([]);
  });
});
