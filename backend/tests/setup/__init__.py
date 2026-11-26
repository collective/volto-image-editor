"""Install and uninstall."""

from collective.imageeditor.interfaces import DEFAULT_CANVAS_PRESETS
from collective.imageeditor.interfaces import DEFAULT_FONTS


BEHAVIOR = "collective.imageeditor.design"

PERMISSION = "collective.imageeditor: Use background removal"

#: Registry records and their defaults.
RECORDS: list[tuple[str, object]] = [
    ("collective.imageeditor.background_removal", True),
    ("collective.imageeditor.max_canvas_size", 4096),
    ("collective.imageeditor.export_format", "auto"),
    ("collective.imageeditor.export_quality", 92),
    ("collective.imageeditor.canvas_presets", DEFAULT_CANVAS_PRESETS),
    ("collective.imageeditor.fonts", DEFAULT_FONTS),
    ("collective.imageeditor.max_asset_size", 15),
]
