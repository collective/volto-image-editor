import { useEffect, useId } from 'react';
import type { FormWidgetProps } from '@plone/types';
import { Button, Description, Label } from '@plone/quanta';
import { useOptionalFormContext } from '@plone/helpers';
import { useTranslation } from 'react-i18next';
import { markDesignField } from '../../helpers/designField';

export type DesignValue = { layers?: unknown[]; [key: string]: unknown };

export type DesignWidgetProps = FormWidgetProps<DesignValue | null>;

/**
 * The layers kept with an image (`image_design`): the image editor writes
 * them; here the editor sees that they exist and can drop them. Without
 * layers, it shows nothing.
 */
export function DesignWidget({
  value,
  onChange,
  label,
  disabled,
  readOnly,
  className,
}: DesignWidgetProps) {
  const { t } = useTranslation();
  const id = useId();
  const form = useOptionalFormContext();

  // Tells the image widget that this form keeps the layers, also for a new
  // item, which has no value for the field yet.
  useEffect(() => {
    if (form) markDesignField(form);
  }, [form]);

  const count = Array.isArray(value?.layers) ? value.layers.length : 0;
  if (!count) return null;

  return (
    <div
      role="group"
      aria-labelledby={label ? `${id}-label` : undefined}
      className={['image-editor-design-widget', className]
        .filter(Boolean)
        .join(' ')}
    >
      {label && <Label id={`${id}-label`}>{label}</Label>}
      <p className="image-editor-design-widget__count">
        {t('imageEditor.design.layers', { count })}
      </p>
      {!readOnly && (
        <div>
          <Button
            type="button"
            variant="neutral"
            accent
            isDisabled={disabled}
            aria-describedby={`${id}-help`}
            onPress={() => onChange(null)}
          >
            {t('imageEditor.design.forget')}
          </Button>
        </div>
      )}
      <Description id={`${id}-help`}>
        {t('imageEditor.design.forgetHelp')}
      </Description>
    </div>
  );
}

DesignWidget.displayName = 'DesignWidget';
