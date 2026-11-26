"""The asset view, called in process; over HTTP in tests/api/test_content.py."""

from .. import data_url
from .. import image_bytes
from .. import make_design
from collective.imageeditor.browser.asset import DesignAssetView
from collective.imageeditor.design.assets import store_design
from zExceptions import NotFound

import hashlib
import pytest


PNG = image_bytes()
SHA = hashlib.sha256(PNG).hexdigest()


class TestDesignAssetView:
    @pytest.fixture(autouse=True)
    def _setup(self, portal, image, layer_request):
        self.portal = portal
        self.image = image
        self.request = layer_request

    def view(self, context, *segments):
        view = DesignAssetView(context, self.request)
        for segment in segments:
            view = view.publishTraverse(self.request, segment)
        return view

    def test_registered(self):
        from plone import api

        view = api.content.get_view("image-design-asset", self.image, self.request)
        assert isinstance(view, DesignAssetView)

    def test_uncommitted(self):
        """A blob not yet committed is returned as bytes."""
        store_design(self.image, make_design(data_url(PNG)))
        assert self.view(self.image, SHA)() == PNG
        assert self.request.response.getHeader("Content-Type") == "image/png"

    def test_no_assets(self):
        with pytest.raises(NotFound):
            self.view(self.image, SHA)()

    def test_not_annotatable(self):
        with pytest.raises(NotFound):
            self.view(object(), SHA)()

    def test_no_hash(self):
        store_design(self.image, make_design(data_url(PNG)))
        with pytest.raises(NotFound):
            self.view(self.image)()

    def test_two_segments(self):
        with pytest.raises(NotFound):
            self.view(self.image, SHA, "more")
