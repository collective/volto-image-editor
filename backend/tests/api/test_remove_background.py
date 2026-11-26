from .. import data_url
from .. import image_bytes

import base64
import pytest


PNG = image_bytes("PNG", "red")


def error(response) -> dict:
    return response.json()["error"]


class TestRemoveBackground:
    @pytest.fixture(autouse=True)
    def _setup(self, session):
        """Background removal is enabled by default."""
        self.session = session

    def post(self, body, user: str = "Manager", **kwargs):
        return self.session(user).post("@remove-background", json=body, **kwargs)

    def test_success(self, fake_rembg):
        response = self.post({"image": data_url(PNG)})
        assert response.status_code == 200
        data = response.json()
        assert data["content_type"] == "image/png"
        prefix = "data:image/png;base64,"
        assert data["image"].startswith(prefix)
        assert base64.b64decode(data["image"][len(prefix) :]) == fake_rembg.result
        assert fake_rembg.calls == [(PNG, "session:u2net")]

    def test_on_content(self, fake_rembg):
        response = self.session().post(
            "image/@remove-background", json={"image": data_url(PNG)}
        )
        assert response.status_code == 200

    def test_session_reused(self, fake_rembg):
        self.post({"image": data_url(PNG)})
        self.post({"image": data_url(image_bytes("JPEG"), "image/jpeg")})
        assert [session for _, session in fake_rembg.calls] == [
            "session:u2net",
            "session:u2net",
        ]

    def test_disabled(self, set_records, fake_rembg):
        set_records(background_removal=False)
        response = self.post({"image": data_url(PNG)})
        assert response.status_code == 503
        assert error(response) == {
            "type": "ServiceUnavailable",
            "message": "Background removal is disabled on this site.",
        }
        assert fake_rembg.calls == []

    def test_engine_missing(self, no_rembg):
        response = self.post({"image": data_url(PNG)})
        assert response.status_code == 503
        assert error(response) == {
            "type": "ServiceUnavailable",
            "message": "The background removal engine is not installed on this server.",
        }

    @pytest.mark.parametrize(
        "body", [{}, {"image": ""}, {"image": 42}, {"picture": "data:"}]
    )
    def test_missing_image(self, fake_rembg, body):
        response = self.post(body)
        assert response.status_code == 400
        assert error(response) == {
            "type": "BadRequest",
            "message": "Send the image as a data URL in the 'image' key.",
        }

    @pytest.mark.parametrize("body", ["not json", "[1, 2]"])
    def test_malformed_body(self, fake_rembg, body):
        response = self.session().post(
            "@remove-background",
            data=body,
            headers={"Content-Type": "application/json"},
        )
        assert response.status_code == 400
        assert error(response)["type"] == "BadRequest"

    @pytest.mark.parametrize(
        "image,message",
        [
            (
                data_url(b"<svg/>", "image/svg+xml"),
                "Unsupported image type image/svg+xml: use PNG, JPEG, WebP or GIF.",
            ),
            ("https://example.org/a.png", "The image is not a data URL."),
            ("data:image/png;base64,@@@", "The image data is not valid base64."),
        ],
    )
    def test_bad_image(self, fake_rembg, image, message):
        response = self.post({"image": image})
        assert response.status_code == 400
        assert error(response) == {"type": "BadRequest", "message": message}
        assert fake_rembg.calls == []

    def test_too_large(self, set_records, fake_rembg):
        set_records(max_asset_size=1)
        big = b"\x89PNG\r\n\x1a\n" + b"\0" * (1024 * 1024)
        response = self.post({"image": data_url(big)})
        assert response.status_code == 413
        assert error(response) == {
            "type": "PayloadTooLarge",
            "message": "The image is too large.",
        }
        assert fake_rembg.calls == []

    def test_engine_error(self, fake_rembg):
        fake_rembg.error = RuntimeError("cannot identify image file")
        response = self.post({"image": data_url(PNG)})
        assert response.status_code == 400
        assert error(response) == {
            "type": "BadRequest",
            "message": "The background of this image could not be removed.",
        }

    def test_translated(self, fake_rembg, set_records):
        from plone.registry.interfaces import IRegistry
        from zope.component import getUtility

        registry = getUtility(IRegistry)
        registry["plone.available_languages"] = ["en", "pt-br"]
        registry["plone.use_request_negotiation"] = True
        set_records(background_removal=False)
        response = self.post(
            {"image": data_url(PNG)}, headers={"Accept-Language": "pt-br"}
        )
        assert error(response)["message"] == (
            "A remoção de fundo está desativada neste site."
        )

    def test_contributor(self, fake_rembg):
        assert self.post({"image": data_url(PNG)}, "contributor").status_code == 200

    @pytest.mark.parametrize("user", ["member", "Anonymous"])
    def test_not_allowed(self, fake_rembg, user):
        assert self.post({"image": data_url(PNG)}, user).status_code == 401
        assert fake_rembg.calls == []
