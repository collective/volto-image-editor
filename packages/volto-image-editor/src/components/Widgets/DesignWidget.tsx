import { Button } from 'semantic-ui-react';
import { defineMessages, useIntl } from 'react-intl';
import FormFieldWrapper from '@plone/volto/components/manage/Widgets/FormFieldWrapper';

const messages = defineMessages({
  layers: {
    id: 'The image keeps {count, plural, one {# layer} other {# layers}} to edit it again.',
    defaultMessage:
      'The image keeps {count, plural, one {# layer} other {# layers}} to edit it again.',
  },
  forget: { id: 'Forget the layers', defaultMessage: 'Forget the layers' },
  forgetHelp: {
    id: 'The image stays as it is; the editor starts from it next time.',
    defaultMessage:
      'The image stays as it is; the editor starts from it next time.',
  },
});

interface DesignWidgetProps {
  id: string;
  value?: { layers?: unknown[] } | null;
  onChange: (id: string, value: unknown) => void;
  isDisabled?: boolean;
  [key: string]: unknown;
}

/**
 * The layers kept with an image (`image_design`): the image editor writes
 * them; here the editor sees that they exist and can drop them.
 */
const DesignWidget = (props: DesignWidgetProps) => {
  const intl = useIntl();
  const { id, value, onChange, isDisabled } = props;
  const count = Array.isArray(value?.layers) ? value.layers.length : 0;
  if (!count) return null;
  return (
    <FormFieldWrapper {...props} className="image-editor-design-widget">
      <p>{intl.formatMessage(messages.layers, { count })}</p>
      <Button
        type="button"
        basic
        disabled={isDisabled}
        onClick={() => onChange(id, null)}
      >
        {intl.formatMessage(messages.forget)}
      </Button>
      <p className="help">{intl.formatMessage(messages.forgetHelp)}</p>
    </FormFieldWrapper>
  );
};

export default DesignWidget;
