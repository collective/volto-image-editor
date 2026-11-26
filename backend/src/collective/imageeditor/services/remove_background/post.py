"""``@remove-background``: remove the background of an image with rembg."""

from collective.imageeditor import _
from collective.imageeditor import logger
from collective.imageeditor.design.assets import AssetTooLarge
from collective.imageeditor.design.assets import decode_data_url
from collective.imageeditor.design.assets import InvalidAsset
from collective.imageeditor.utils.background import engine_available
from collective.imageeditor.utils.background import remove_background
from collective.imageeditor.utils.settings import max_asset_bytes
from collective.imageeditor.utils.settings import setting
from plone.restapi.deserializer import json_body
from plone.restapi.exceptions import DeserializationError
from plone.restapi.services import Service
from typing import Any
from zope.i18n import translate

import base64


class RemoveBackgroundPost(Service):
    """Remove the background of an image.

    Request: ``{"image": "data:image/png;base64,..."}``, a PNG, JPEG, WebP
    or GIF image no larger than ``max_asset_size``.

    Response: ``{"image": "data:image/png;base64,...", "content_type":
    "image/png"}``, a PNG with a transparent background.

    Errors use plone.restapi's format, ``{"error": {"type", "message"}}``:
    503 when background removal is disabled or rembg is not installed, 413
    when the image is too large, and 400 for any other bad request or an
    image rembg cannot process.
    """

    def error(self, status: int, error_type: str, message: Any) -> dict[str, Any]:
        """Answer with an error.

        :param status: HTTP status.
        :param error_type: The ``type`` of the error.
        :param message: Translatable message.
        :returns: The response body.
        """
        self.request.response.setStatus(status)
        return {
            "error": {
                "type": error_type,
                "message": translate(message, context=self.request),
            }
        }

    def reply(self) -> dict[str, Any]:
        """Remove the background.

        :returns: The image without its background, or an error.
        """
        if not setting("background_removal"):
            return self.error(
                503,
                "ServiceUnavailable",
                _("Background removal is disabled on this site."),
            )
        if not engine_available():
            return self.error(
                503,
                "ServiceUnavailable",
                _("The background removal engine is not installed on this server."),
            )
        try:
            image = json_body(self.request).get("image")
        except DeserializationError:
            image = None
        if not isinstance(image, str) or not image:
            return self.error(
                400,
                "BadRequest",
                _("Send the image as a data URL in the 'image' key."),
            )
        try:
            data, content_type = decode_data_url(image, max_asset_bytes())
        except AssetTooLarge as exc:
            return self.error(413, "PayloadTooLarge", exc.message)
        except InvalidAsset as exc:
            return self.error(400, "BadRequest", exc.message)
        try:
            result = remove_background(data)
        except Exception:
            logger.exception("rembg failed for a %s image", content_type)
            return self.error(
                400,
                "BadRequest",
                _("The background of this image could not be removed."),
            )
        encoded = base64.b64encode(result).decode("ascii")
        return {
            "image": f"data:image/png;base64,{encoded}",
            "content_type": "image/png",
        }
