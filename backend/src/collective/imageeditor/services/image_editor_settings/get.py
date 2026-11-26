"""``@image-editor-settings``: what the editor needs to know about the site."""

from collective.imageeditor.utils.background import engine_available
from collective.imageeditor.utils.settings import canvas_presets
from collective.imageeditor.utils.settings import fonts
from collective.imageeditor.utils.settings import max_asset_bytes
from collective.imageeditor.utils.settings import setting
from plone.restapi.services import Service
from typing import Any


class ImageEditorSettingsGet(Service):
    """Return the editor settings.

    Response::

        {
          "background_removal": false,
          "max_canvas_size": 4096,
          "export_format": "auto",
          "export_quality": 92,
          "canvas_presets": [{"label": "Square", "width": 1080, "height": 1080}],
          "fonts": ["system-ui, sans-serif"],
          "max_asset_size": 15728640
        }
    """

    def reply(self) -> dict[str, Any]:
        """Return the settings.

        :returns: The settings; ``background_removal`` is true only when it
            is enabled and rembg is installed, and ``max_asset_size`` is in
            bytes.
        """
        max_canvas_size = int(setting("max_canvas_size"))
        return {
            "background_removal": bool(setting("background_removal"))
            and engine_available(),
            "max_canvas_size": max_canvas_size,
            "export_format": setting("export_format"),
            "export_quality": int(setting("export_quality")),
            "canvas_presets": canvas_presets(
                setting("canvas_presets"), max_canvas_size
            ),
            "fonts": fonts(setting("fonts")),
            "max_asset_size": max_asset_bytes(),
        }
