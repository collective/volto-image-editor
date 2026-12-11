import type { FormApi } from '@plone/helpers';

/** The field of an image whose layers `collective.imageeditor` keeps. */
export const DESIGN_FIELD = 'image_design';
/** The image field the design belongs to. */
export const DESIGN_OF = 'image';

// The forms of any content type: their values have no type in common.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyForm = FormApi<any>;

/** The forms whose schema has the design field, as its widget reports. */
const formsWithField = new WeakSet<AnyForm>();

/** Records that a form shows the design field (from its widget). */
export function markDesignField(form: AnyForm) {
  formsWithField.add(form);
}

/**
 * Whether a form has the design field: the edited content has a value for
 * it, or the form shows its widget (a new item has no value yet).
 */
export function hasDesignField(form: AnyForm | null | undefined) {
  if (!form) return false;
  const values = form.getValues();
  return (
    formsWithField.has(form) ||
    (!!values && typeof values === 'object' && DESIGN_FIELD in values)
  );
}
