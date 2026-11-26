from .. import BASE_DESIGN
from .. import data_url
from .. import image_bytes
from .. import make_design
from collective.imageeditor.design.field import DesignField
from collective.imageeditor.design.field import IDesignField
from collective.imageeditor.design.field import InvalidDesign
from plone.schema import IJSONField

import copy
import pytest


SHA = "a" * 64


class TestDesignField:
    @pytest.fixture(autouse=True)
    def _setup(self, portal):
        self.field = DesignField(__name__="image_design", required=False)

    def test_interfaces(self):
        assert IDesignField.providedBy(self.field)
        assert IJSONField.providedBy(self.field)

    def test_schema(self):
        """The schema is always schema.json, as plone.schema exposes it."""
        assert self.field.json_schema["title"] == "Image editor design"
        field = DesignField(schema='{"type": "object"}')
        assert field.json_schema["title"] == "Image editor design"

    def test_valid(self):
        self.field.validate(BASE_DESIGN)
        self.field.validate(make_design(data_url(image_bytes())))

    def test_none(self):
        self.field.validate(None)

    def test_schema_error(self):
        value = copy.deepcopy(BASE_DESIGN)
        value["version"] = 2
        with pytest.raises(InvalidDesign) as exc:
            self.field.validate(value)
        assert exc.value.doc() == "Invalid design: /version: 1 was expected"
        assert exc.value.args[1] == "image_design"

    def test_asset_error(self):
        with pytest.raises(InvalidDesign) as exc:
            self.field.validate(make_design(data_url(b"<svg/>", "image/svg+xml")))
        assert exc.value.doc() == (
            "Unsupported image type image/svg+xml: use PNG, JPEG, WebP or GIF."
        )

    def test_unbound_accepts_references(self):
        self.field.validate(make_design(f"asset:{SHA}"))

    def test_bound_to_content_checks_references(self, image):
        bound = self.field.bind(image)
        with pytest.raises(InvalidDesign) as exc:
            bound.validate(make_design(f"asset:{SHA}"))
        assert exc.value.doc() == f"Unknown image {SHA} in layer image-0."

    def test_bound_to_other_object(self):
        """A field bound to something else than content checks no references."""
        self.field.bind(object()).validate(make_design(f"asset:{SHA}"))

    def test_translated(self, monkeypatch):
        from zope.publisher.browser import TestRequest

        request = TestRequest(environ={"HTTP_ACCEPT_LANGUAGE": "pt-br"})
        monkeypatch.setattr(
            "collective.imageeditor.design.field.getRequest", lambda: request
        )
        value = copy.deepcopy(BASE_DESIGN)
        value["version"] = 2
        with pytest.raises(InvalidDesign) as exc:
            self.field.validate(value)
        assert exc.value.doc() == "Design inválido: /version: 1 was expected"
