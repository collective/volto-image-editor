"""Deserialize a design sent to the REST API."""

from collective.imageeditor import _
from collective.imageeditor.design.assets import to_references
from collective.imageeditor.design.field import IDesignField
from collective.imageeditor.design.field import InvalidDesign
from collective.imageeditor.interfaces import IBrowserLayer
from plone.dexterity.interfaces import IDexterityContent
from plone.restapi.deserializer.dxfields import DefaultFieldDeserializer
from plone.restapi.interfaces import IFieldDeserializer
from typing import Any
from zope.component import adapter
from zope.interface import implementer

import json


@implementer(IFieldDeserializer)
@adapter(IDesignField, IDexterityContent, IBrowserLayer)
class DesignFieldDeserializer(DefaultFieldDeserializer):
    """Validate a design and map this item's asset URLs to references.

    The design is validated against the schema and its pictures are checked
    (:class:`~collective.imageeditor.design.field.DesignField`); errors
    become a 400 response. Data URLs are kept: storing the field moves them
    into assets. Mapping the URLs the serializer gave back to references
    lets an unchanged design compare equal to the stored one.
    """

    def __call__(self, value: Any) -> Any:
        """Deserialize a design.

        :param value: A dict, or its JSON text.
        :returns: The validated design.
        :raises zope.schema.interfaces.ValidationError: When it is invalid.
        """
        if isinstance(value, str):
            try:
                value = json.loads(value)
            except ValueError as exc:
                raise InvalidDesign(
                    _("The design is not valid JSON."), self.field.__name__
                ) from exc
        self.field.validate(value)
        return to_references(self.context, value)
