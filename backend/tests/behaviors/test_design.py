from .. import data_url
from .. import image_bytes
from .. import make_design
from collective.imageeditor.behaviors.design import IImageDesign
from collective.imageeditor.design.assets import asset_storage
from collective.imageeditor.design.field import IDesignField
from plone.autoform.interfaces import IFormFieldProvider
from plone.behavior.interfaces import IBehavior
from plone.dexterity.utils import iterSchemata
from zope.component import getUtility

import hashlib
import pytest


PNG = image_bytes()
SHA = hashlib.sha256(PNG).hexdigest()


class TestBehavior:
    @pytest.fixture(autouse=True)
    def _setup(self, portal, image):
        self.portal = portal
        self.image = image

    def test_registered(self):
        behavior = getUtility(IBehavior, name="collective.imageeditor.design")
        assert behavior.interface is IImageDesign
        assert IFormFieldProvider.providedBy(IImageDesign)

    def test_field(self):
        field = IImageDesign["image_design"]
        assert IDesignField.providedBy(field)
        assert field.required is False
        assert field.title.default == "Image design"
        assert field.description.default == "The layers of the image, to edit it again."
        assert field.widget == "image_design"

    def test_on_image(self):
        assert IImageDesign in iterSchemata(self.image)

    def test_empty(self):
        assert IImageDesign(self.image).image_design is None

    def test_set_through_field(self):
        """Writing through the field stores the design and its picture."""
        field = IImageDesign["image_design"]
        adapter = field.interface(self.image)
        field.set(adapter, make_design(data_url(PNG)))
        value = field.get(IImageDesign(self.image))
        assert value["layers"][0]["src"] == f"asset:{SHA}"
        assert list(asset_storage(self.image).keys()) == [SHA]

    def test_clear(self):
        adapter = IImageDesign(self.image)
        adapter.image_design = make_design(data_url(PNG))
        adapter.image_design = None
        assert adapter.image_design is None
        assert asset_storage(self.image) is None

    def test_not_an_attribute(self):
        """The design lives in annotations, not on the item."""
        IImageDesign(self.image).image_design = make_design()
        assert "image_design" not in self.image.__dict__
