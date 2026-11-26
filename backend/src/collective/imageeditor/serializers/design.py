"""Serialize a design with the URLs of its pictures."""

from collective.imageeditor.design.assets import to_urls
from collective.imageeditor.design.field import IDesignField
from collective.imageeditor.interfaces import IBrowserLayer
from plone.dexterity.interfaces import IDexterityContent
from plone.restapi.interfaces import IFieldSerializer
from plone.restapi.serializer.converters import json_compatible
from plone.restapi.serializer.dxfields import DefaultFieldSerializer
from typing import Any
from zope.component import adapter
from zope.interface import implementer


@implementer(IFieldSerializer)
@adapter(IDesignField, IDexterityContent, IBrowserLayer)
class DesignFieldSerializer(DefaultFieldSerializer):
    """Give each ``asset:<sha>`` as ``<item URL>/@@image-design-asset/<sha>``."""

    def __call__(self) -> Any:
        """Serialize the design.

        :returns: The design with asset URLs, or ``None``.
        """
        value = self.get_value()
        if value is None:
            return None
        return json_compatible(to_urls(self.context, value))
