"""Read the editor settings from the registry."""

from collective.imageeditor.interfaces import IImageEditorSettings
from collective.imageeditor.interfaces import SETTINGS_PREFIX
from plone.registry.interfaces import IRegistry
from typing import Any
from typing import TypedDict
from zope.component import queryUtility


#: Bytes in a megabyte, the unit of ``max_asset_size``.
MEGABYTE: int = 1024 * 1024

#: Bounds of a canvas side, as in the design schema.
MAX_SIDE: int = 16384


class CanvasPreset(TypedDict):
    """A canvas size offered by the editor."""

    label: str
    width: int
    height: int


def setting(name: str) -> Any:
    """Return one setting, or its default when the record is missing.

    The record is missing while the add-on is not installed, or before an
    upgrade adds it.

    :param name: Field name in :class:`IImageEditorSettings`.
    :returns: The stored value, else the field's default.
    """
    registry = queryUtility(IRegistry)
    value = None
    if registry is not None:
        value = registry.get(f"{SETTINGS_PREFIX}.{name}")
    if value is None:
        value = IImageEditorSettings.get(name).default
    return value


def max_asset_bytes() -> int:
    """Return the largest image accepted, in bytes.

    :returns: ``max_asset_size`` converted from megabytes.
    """
    return int(setting("max_asset_size")) * MEGABYTE


def parse_preset(line: str, max_side: int) -> CanvasPreset | None:
    """Parse one ``Label|width|height`` line.

    :param line: The registry value.
    :param max_side: Largest width or height allowed.
    :returns: The preset, or ``None`` when the line is malformed or a side is
        out of bounds.
    """
    parts = [part.strip() for part in line.split("|")]
    if len(parts) != 3 or not parts[0]:
        return None
    label, width, height = parts
    if not (width.isdigit() and height.isdigit()):
        return None
    sides = (int(width), int(height))
    if not all(1 <= side <= min(max_side, MAX_SIDE) for side in sides):
        return None
    return {"label": label, "width": sides[0], "height": sides[1]}


def canvas_presets(lines: list[str] | None, max_side: int) -> list[CanvasPreset]:
    """Parse the canvas presets, skipping malformed lines.

    :param lines: The registry value.
    :param max_side: Largest width or height allowed.
    :returns: The valid presets, in order.
    """
    presets = (parse_preset(line, max_side) for line in lines or [])
    return [preset for preset in presets if preset is not None]


def fonts(lines: list[str] | None) -> list[str]:
    """Return the font families, without blank lines.

    :param lines: The registry value.
    :returns: Stripped, non-empty values.
    """
    return [line.strip() for line in lines or [] if line.strip()]
