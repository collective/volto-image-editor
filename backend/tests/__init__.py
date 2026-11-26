"""Tests for collective.imageeditor."""

from io import BytesIO
from PIL import Image
from typing import Any

import base64
import copy


def image_bytes(fmt: str = "PNG", color: str = "red", size: tuple = (4, 3)) -> bytes:
    """Return a small image file.

    :param fmt: A Pillow format: PNG, JPEG, WEBP or GIF.
    :param color: Fill color; different colors give different hashes.
    :param size: Pixel size.
    """
    buffer = BytesIO()
    mode = "RGB" if fmt == "JPEG" else "RGBA"
    Image.new(mode, size, color).save(buffer, fmt)
    return buffer.getvalue()


def data_url(data: bytes, content_type: str = "image/png") -> str:
    """Return a base64 data URL."""
    return f"data:{content_type};base64,{base64.b64encode(data).decode('ascii')}"


#: A design with one layer of each type, and no picture yet.
BASE_DESIGN: dict[str, Any] = {
    "version": 1,
    "width": 800,
    "height": 600,
    "background": "#ffffff",
    "layers": [
        {
            "id": "photo",
            "type": "image",
            "x": 0,
            "y": 0,
            "width": 400,
            "height": 300,
            "src": "https://example.org/photo.png",
        },
        {
            "id": "title",
            "type": "text",
            "x": 10,
            "y": 10,
            "width": 300,
            "height": 50,
            "text": "Hello",
            "fontFamily": "Georgia, serif",
            "fontSize": 32,
            "color": "#000000",
        },
        {
            "id": "box",
            "type": "shape",
            "x": 100,
            "y": 100,
            "width": 50,
            "height": 50,
            "shape": "rectangle",
            "fill": "#ff0000",
            "stroke": None,
        },
    ],
}


#: Image layer keys a tuple of :func:`make_design` sets, in order.
SOURCE_KEYS: tuple[str, ...] = ("src", "originalSrc", "alphaMask")


def make_design(*sources: str | tuple[str | None, ...]) -> dict[str, Any]:
    """Return a design with one image layer per source.

    :param sources: ``src`` values, or ``(src, originalSrc[, alphaMask])``
        tuples; a ``None`` in a tuple leaves that key out.
    """
    result = copy.deepcopy(BASE_DESIGN)
    template = result["layers"][0]
    layers = []
    for index, source in enumerate(sources):
        layer = copy.deepcopy(template)
        layer["id"] = f"image-{index}"
        if isinstance(source, tuple):
            for key, value in zip(SOURCE_KEYS, source, strict=False):
                if value is not None:
                    layer[key] = value
        else:
            layer["src"] = source
        layers.append(layer)
    result["layers"] = layers + result["layers"][1:]
    return result
