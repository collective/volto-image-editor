from collective.imageeditor.utils import settings

import pytest


@pytest.mark.parametrize(
    "line,expected",
    [
        ("Square|1080|1080", {"label": "Square", "width": 1080, "height": 1080}),
        (" A | 1 | 2 ", {"label": "A", "width": 1, "height": 2}),
        ("Max|16384|1", {"label": "Max", "width": 16384, "height": 1}),
        ("Over|16385|1", None),
        ("Zero|0|1", None),
        ("Short|1", None),
        ("|1|1", None),
        ("A|b|1", None),
        ("A|1|-1", None),
    ],
)
def test_parse_preset(line, expected):
    assert settings.parse_preset(line, 16384) == expected


def test_parse_preset_max_side():
    assert settings.parse_preset("A|101|1", 100) is None


def test_setting_without_registry(monkeypatch):
    """Without a registry, as outside a site, defaults are used."""
    monkeypatch.setattr(settings, "queryUtility", lambda iface: None)
    assert settings.setting("max_canvas_size") == 4096
    assert settings.max_asset_bytes() == 15 * 1024 * 1024
