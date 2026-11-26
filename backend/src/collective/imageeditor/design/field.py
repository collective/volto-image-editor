"""``DesignField``: a JSON field holding a design."""

from collective.imageeditor import _
from collective.imageeditor.design.assets import InvalidAsset
from collective.imageeditor.design.assets import prepare
from collective.imageeditor.design.validate import schema_error
from collective.imageeditor.design.validate import schema_text
from plone.dexterity.interfaces import IDexterityContent
from plone.schema import IJSONField
from plone.schema import JSONField
from typing import Any
from zope.globalrequest import getRequest
from zope.i18n import translate
from zope.interface import implementer
from zope.schema import Field
from zope.schema.interfaces import ValidationError


class IDesignField(IJSONField):
    """A JSON field holding a design valid against ``schema.json``."""


class InvalidDesign(ValidationError):
    """The design is not valid."""

    def __init__(self, message: Any, field_name: str = "") -> None:
        """Keep the message.

        :param message: A translatable message, or text.
        :param field_name: Name of the field.
        """
        super().__init__(message, field_name)
        self.message = message

    def doc(self) -> str:
        """Return the message, translated for the current request.

        plone.restapi reports ``doc()`` as the error message of a field.

        :returns: The translated message.
        """
        return str(translate(self.message, context=getRequest()))


@implementer(IDesignField)
class DesignField(JSONField):
    """A design: the schema is ``schema.json``, and its pictures are checked.

    When the field is bound to a content item, references to stored assets
    must exist in it.
    """

    def __init__(self, **kw: Any) -> None:
        """Create the field with the design schema.

        :param kw: Field arguments; ``schema`` is always ``schema.json``.
        """
        kw["schema"] = schema_text()
        super().__init__(**kw)

    def _validate(self, value: Any) -> None:
        """Validate a design.

        :param value: The decoded JSON value.
        :raises InvalidDesign: When it does not match the schema, or one of
            its pictures cannot be accepted.
        """
        Field._validate(self, value)
        message = schema_error(value)
        if message is not None:
            raise InvalidDesign(
                _("Invalid design: ${error}", mapping={"error": message}),
                self.__name__,
            )
        context = self.context if IDexterityContent.providedBy(self.context) else None
        try:
            prepare(context, value)
        except InvalidAsset as exc:
            raise InvalidDesign(exc.message, self.__name__) from exc
