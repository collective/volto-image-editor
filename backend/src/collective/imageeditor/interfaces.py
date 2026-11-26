"""Module where all interfaces, events and exceptions live."""

from collective.imageeditor import _
from zope import schema
from zope.interface import Interface
from zope.publisher.interfaces.browser import IDefaultBrowserLayer


#: Prefix of the registry records of :class:`IImageEditorSettings`.
SETTINGS_PREFIX = "collective.imageeditor"

DEFAULT_CANVAS_PRESETS: list[str] = [
    "Square|1080|1080",
    "Landscape 16:9|1920|1080",
    "Portrait 4:5|1080|1350",
    "Story 9:16|1080|1920",
    "Banner|1500|500",
    "Open Graph|1200|630",
]

DEFAULT_FONTS: list[str] = [
    "system-ui, sans-serif",
    "Georgia, serif",
    '"Courier New", monospace',
    "Arial, Helvetica, sans-serif",
    '"Times New Roman", serif',
]


class IBrowserLayer(IDefaultBrowserLayer):
    """Marker interface that defines a browser layer."""


class IImageEditorSettings(Interface):
    """Registry records of the image editor, prefixed ``collective.imageeditor``."""

    background_removal = schema.Bool(
        title=_("label_background_removal", default="Background removal"),
        description=_(
            "help_background_removal",
            default=(
                "Enable the remove-background tool. It is available only when "
                "the server has the optional rembg engine, installed with the "
                "[rembg] extra."
            ),
        ),
        required=False,
        default=True,
    )

    max_canvas_size = schema.Int(
        title=_("label_max_canvas_size", default="Maximum canvas size"),
        description=_(
            "help_max_canvas_size",
            default=(
                "Longest side, in pixels, of a canvas or of an imported image. "
                "Larger images are scaled down."
            ),
        ),
        required=True,
        default=4096,
        min=256,
        max=16384,
    )

    export_format = schema.Choice(
        title=_("label_export_format", default="Export format"),
        description=_(
            "help_export_format",
            default=(
                "Format of the image saved by the editor. Same as the source "
                "keeps the format of the edited image, or PNG when it cannot."
            ),
        ),
        vocabulary="collective.imageeditor.ExportFormats",
        required=True,
        default="auto",
    )

    export_quality = schema.Int(
        title=_("label_export_quality", default="Export quality"),
        description=_(
            "help_export_quality",
            default="Quality of JPEG and WebP exports, from 1 to 100.",
        ),
        required=True,
        default=92,
        min=1,
        max=100,
    )

    canvas_presets = schema.List(
        title=_("label_canvas_presets", default="Canvas presets"),
        description=_(
            "help_canvas_presets",
            default=(
                "Sizes offered for a new canvas, one per line, as "
                "Label|width|height. Lines in another form are ignored."
            ),
        ),
        value_type=schema.TextLine(),
        required=False,
        default=DEFAULT_CANVAS_PRESETS,
    )

    fonts = schema.List(
        title=_("label_fonts", default="Fonts"),
        description=_(
            "help_fonts",
            default=(
                "Fonts offered for text layers, one CSS font-family value per "
                "line. The fonts must be available in the browser."
            ),
        ),
        value_type=schema.TextLine(),
        required=False,
        default=DEFAULT_FONTS,
    )

    max_asset_size = schema.Int(
        title=_("label_max_asset_size", default="Maximum image size (MB)"),
        description=_(
            "help_max_asset_size",
            default=(
                "Largest image, in megabytes, accepted in a design or by the "
                "remove-background tool."
            ),
        ),
        required=True,
        default=15,
        min=1,
        max=1024,
    )
