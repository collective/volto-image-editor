"""The ``image_design`` field through the content REST API."""

from .. import data_url
from .. import image_bytes
from .. import make_design
from collective.imageeditor.design.assets import asset_storage
from collective.imageeditor.design.assets import load_design

import base64
import hashlib
import pytest
import transaction


PNG = image_bytes("PNG", "red")
PNG_SHA = hashlib.sha256(PNG).hexdigest()
OTHER = image_bytes("JPEG", "green")
OTHER_SHA = hashlib.sha256(OTHER).hexdigest()


def errors(response) -> str:
    assert response.status_code == 400
    return response.json()["message"]


class TestImageDesignField:
    @pytest.fixture(autouse=True)
    def _setup(self, portal, session):
        self.portal = portal
        self.manager = session()
        self.asset_base = f"{portal['image'].absolute_url()}/@@image-design-asset"

    def patch(self, value):
        return self.manager.patch("image", json={"image_design": value})

    def get(self):
        response = self.manager.get("image")
        assert response.status_code == 200
        return response.json()["image_design"]

    def stored(self):
        transaction.begin()
        return load_design(self.portal["image"])

    def test_empty(self):
        assert self.get() is None

    def test_types(self):
        response = self.manager.get("@types/Image")
        assert response.json()["properties"]["image_design"] == {
            "behavior": "collective.imageeditor.design",
            "description": "The layers of the image, to edit it again.",
            "factory": "JSONField",
            "title": "Image design",
            "type": "dict",
            "widget": "image_design",
        }

    def test_patch_and_get(self):
        value = make_design(
            (data_url(OTHER, "image/jpeg"), data_url(PNG)),
            "https://example.org/a.png",
        )
        assert self.patch(value).status_code == 204
        design = self.get()
        expected = make_design(
            (f"{self.asset_base}/{OTHER_SHA}", f"{self.asset_base}/{PNG_SHA}"),
            "https://example.org/a.png",
        )
        assert design == expected
        stored = self.stored()
        assert stored["layers"][0]["src"] == f"asset:{OTHER_SHA}"
        assert stored["layers"][0]["originalSrc"] == f"asset:{PNG_SHA}"

    def test_round_trip(self):
        """Sending back what GET gave keeps the assets."""
        self.patch(make_design(data_url(PNG)))
        design = self.get()
        design["layers"][1]["text"] = "Changed"
        assert self.patch(design).status_code == 204
        assert self.get() == design
        transaction.begin()
        assert list(asset_storage(self.portal["image"]).keys()) == [PNG_SHA]

    def test_site_relative_urls(self):
        self.patch(make_design(data_url(PNG)))
        design = self.get()
        design["layers"][0]["src"] = f"/++api++/image/@@image-design-asset/{PNG_SHA}"
        assert self.patch(design).status_code == 204
        assert self.stored()["layers"][0]["src"] == f"asset:{PNG_SHA}"

    def test_unchanged_design_not_modified(self):
        self.patch(make_design(data_url(PNG)))
        transaction.begin()
        modified = self.portal["image"].modified()
        assert self.patch(self.get()).status_code == 204
        transaction.begin()
        assert self.portal["image"].modified() == modified

    def test_replace_drops_unused_assets(self):
        self.patch(make_design(data_url(PNG), data_url(OTHER, "image/jpeg")))
        self.patch(make_design(data_url(OTHER, "image/jpeg")))
        self.stored()
        assert list(asset_storage(self.portal["image"]).keys()) == [OTHER_SHA]

    def test_json_text(self):
        import json

        value = json.dumps(make_design(data_url(PNG)))
        assert self.patch(value).status_code == 204
        assert self.get()["layers"][0]["src"] == f"{self.asset_base}/{PNG_SHA}"

    def test_null_clears(self):
        self.patch(make_design(data_url(PNG)))
        assert self.patch(None).status_code == 204
        assert self.get() is None
        transaction.begin()
        assert asset_storage(self.portal["image"]) is None

    def test_create(self):
        response = self.manager.post(
            "/",
            json={
                "@type": "Image",
                "id": "new-image",
                "title": "New image",
                "image": {
                    "data": base64.b64encode(PNG).decode("ascii"),
                    "encoding": "base64",
                    "filename": "new.png",
                    "content-type": "image/png",
                },
                "image_design": make_design(data_url(PNG)),
            },
        )
        assert response.status_code == 201, response.text
        url = response.json()["image_design"]["layers"][0]["src"]
        assert url.endswith(f"/new-image/@@image-design-asset/{PNG_SHA}")

    def test_invalid_schema(self):
        value = make_design()
        value["width"] = 0
        message = errors(self.patch(value))
        assert "Invalid design: /width: 0 is less than the minimum of 1" in message
        assert self.get() is None

    def test_invalid_json_text(self):
        assert "The design is not valid JSON." in errors(self.patch("{nope"))

    def test_svg(self):
        value = make_design(data_url(b"<svg onload='alert(1)'/>", "image/svg+xml"))
        message = errors(self.patch(value))
        assert "Unsupported image type image/svg+xml" in message

    def test_too_large(self, set_records):
        set_records(max_asset_size=1)
        big = b"\x89PNG\r\n\x1a\n" + b"\0" * (1024 * 1024)
        assert "The image is too large." in errors(
            self.patch(make_design(data_url(big)))
        )

    def test_unknown_asset(self):
        message = errors(self.patch(make_design(f"asset:{PNG_SHA}")))
        assert f"Unknown image {PNG_SHA} in layer image-0." in message

    def test_unsupported_url(self):
        message = errors(self.patch(make_design("javascript:alert(1)")))
        assert "Unsupported image source in layer image-0" in message


class TestAssetView:
    @pytest.fixture(autouse=True)
    def _setup(self, portal, session):
        self.portal = portal
        self.session = session
        session().patch("image", json={"image_design": make_design(data_url(PNG))})
        self.anon = session("Anonymous", api=False)
        self.url = f"{portal['image'].absolute_url()}/@@image-design-asset/{PNG_SHA}"

    def test_get(self):
        response = self.anon.get(self.url)
        assert response.status_code == 200
        assert response.content == PNG
        headers = response.headers
        assert headers["Content-Type"] == "image/png"
        assert headers["Content-Length"] == str(len(PNG))
        assert headers["X-Content-Type-Options"] == "nosniff"
        assert headers["Cache-Control"] == "public, max-age=31536000, immutable"
        assert headers["ETag"] == f'"{PNG_SHA}"'
        assert headers["Content-Security-Policy"] == "default-src 'none'"
        assert headers["Content-Disposition"] == f'inline; filename="{PNG_SHA}.png"'

    def test_api(self):
        """The view answers under ++api++, whatever the Accept header."""
        url = self.url.replace("/plone/image/", "/plone/++api++/image/")
        for accept in ("*/*", "image/*", "application/json"):
            response = self.anon.get(url, headers={"Accept": accept})
            assert response.status_code == 200
            assert response.content == PNG

    def test_unknown(self):
        response = self.anon.get(self.url.replace(PNG_SHA, OTHER_SHA))
        assert response.status_code == 404

    def test_no_hash(self):
        response = self.anon.get(self.url.rsplit("/", 1)[0])
        assert response.status_code == 404

    def test_extra_segment(self):
        response = self.anon.get(f"{self.url}/more")
        assert response.status_code == 404

    def test_private(self):
        from plone import api

        transaction.begin()
        with api.env.adopt_roles(["Manager"]):
            folder = api.content.create(
                container=self.portal, type="Folder", id="private", title="Private"
            )
            api.content.move(source=self.portal["image"], target=folder)
        transaction.commit()
        url = f"{folder['image'].absolute_url()}/@@image-design-asset/{PNG_SHA}"
        anonymous = self.anon.get(url, headers={"Accept": "application/json"})
        assert anonymous.status_code == 401
        manager = self.session(api=False).get(url)
        assert manager.status_code == 200
        assert manager.headers["Cache-Control"] == (
            "private, max-age=31536000, immutable"
        )
