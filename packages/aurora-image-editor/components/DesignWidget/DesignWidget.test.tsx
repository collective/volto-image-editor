import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { createFormStore, FormProvider } from '@plone/helpers';
import { hasDesignField } from '../../helpers/designField';
import { DesignWidget } from './DesignWidget';

const design = (count: number) => ({
  version: 1,
  width: 10,
  height: 10,
  layers: Array.from({ length: count }, (_, id) => ({ id })),
});

describe('DesignWidget', () => {
  it('tells how many layers the image keeps, and forgets them', () => {
    const onChange = vi.fn();
    render(
      <DesignWidget
        name="image_design"
        label="Image design"
        value={design(3)}
        onChange={onChange}
      />,
    );
    expect(
      screen.getByText('The image keeps 3 layers to edit it again.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Image design' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Forget the layers' }));
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('uses the singular for one layer', () => {
    render(
      <DesignWidget name="image_design" value={design(1)} onChange={vi.fn()} />,
    );
    expect(
      screen.getByText('The image keeps 1 layer to edit it again.'),
    ).toBeInTheDocument();
  });

  it('shows nothing without layers, but tells the form it has the field', () => {
    const form = createFormStore<Record<string, unknown>>({
      initialValues: { title: '' },
    });
    const { container } = render(
      <FormProvider form={form}>
        <DesignWidget name="image_design" value={null} onChange={vi.fn()} />
      </FormProvider>,
    );
    expect(container).toBeEmptyDOMElement();
    expect(hasDesignField(form)).toBe(true);
  });

  it('cannot forget the layers when read only', () => {
    render(
      <DesignWidget
        name="image_design"
        value={design(2)}
        onChange={vi.fn()}
        readOnly
      />,
    );
    expect(screen.queryByRole('button')).toBeNull();
  });
});
