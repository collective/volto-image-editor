"""``collective.imageeditor.design``: the layers an image was made from."""

from collective.imageeditor import _
from collective.imageeditor.design.assets import load_design
from collective.imageeditor.design.assets import store_design
from collective.imageeditor.design.field import DesignField
from plone.autoform.interfaces import IFormFieldProvider
from plone.dexterity.interfaces import IDexterityContent
from plone.supermodel import model
from typing import Any
from zope.component import adapter
from zope.interface import implementer
from zope.interface import provider


#: Name of the widget the frontend registers for the field.
WIDGET: str = "image_design"


@provider(IFormFieldProvider)
class IImageDesign(model.Schema):
    """The design of an image: its canvas and layers."""

    image_design = DesignField(
        title=_("label_image_design", default="Image design"),
        description=_(
            "help_image_design",
            default="The layers of the image, to edit it again.",
        ),
        widget=WIDGET,
        required=False,
    )


@implementer(IImageDesign)
@adapter(IDexterityContent)
class ImageDesign:
    """Store the design and its pictures in annotations of the item."""

    def __init__(self, context: Any) -> None:
        """Adapt a content item.

        :param context: The content item.
        """
        self.context = context

    @property
    def image_design(self) -> dict[str, Any] | None:
        """Return the stored design, with ``asset:`` references.

        :returns: The design, or ``None``.
        """
        return load_design(self.context)

    @image_design.setter
    def image_design(self, value: dict[str, Any] | None) -> None:
        """Store a design, moving its data URLs into assets.

        :param value: A valid design, or ``None`` to remove it.
        """
        store_design(self.context, value)
