import { describe, expect, it } from 'vitest';
import { createFormStore } from '@plone/helpers';
import { hasDesignField, markDesignField } from './designField';

describe('hasDesignField', () => {
  it('is false without a form', () => {
    expect(hasDesignField(null)).toBe(false);
  });

  it('is true when the content has a value for the field', () => {
    const form = createFormStore({
      initialValues: { image: null, image_design: null },
    });
    expect(hasDesignField(form)).toBe(true);
  });

  it('is true for a new item once the field is shown', () => {
    const form = createFormStore({ initialValues: { title: '' } });
    expect(hasDesignField(form)).toBe(false);
    markDesignField(form);
    expect(hasDesignField(form)).toBe(true);
  });
});
