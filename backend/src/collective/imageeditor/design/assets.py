"""Images of a design, stored once per content item.

Image layers carry their picture in ``src``, the picture before its
background was removed in ``originalSrc``, and in ``alphaMask`` a PNG or WebP
image whose alpha channel says which parts of the picture are visible. The
editor sends new pictures as ``data:`` URLs. When a design is stored, each
one is decoded, checked and kept as a blob keyed by its SHA-256 in an
annotation of the content item, and
the design keeps ``asset:<sha256>`` instead. The REST API gives those back
as URLs of the ``@@image-design-asset`` view, and maps such URLs back to
references when the design is saved again.
"""

from BTrees.OOBTree import OOBTree
from collections.abc import Iterator
from collective.imageeditor import _
from collective.imageeditor.utils.settings import max_asset_bytes
from plone import api
from plone.namedfile.file import NamedBlobImage
from typing import Any
from urllib.parse import unquote
from urllib.parse import urlparse
from zope.annotation.interfaces import IAnnotations

import base64
import binascii
import copy
import hashlib
import re


#: Annotation key of the stored design.
DESIGN_KEY: str = "collective.imageeditor.design"

#: Annotation key of the stored assets, an OOBTree of NamedBlobImage by SHA-256.
ASSETS_KEY: str = "collective.imageeditor.assets"

#: Prefix of a reference to a stored asset.
ASSET_PREFIX: str = "asset:"

#: Name of the view serving stored assets.
ASSET_VIEW: str = "@@image-design-asset"

#: Image layer keys that hold a picture.
SOURCE_KEYS: tuple[str, ...] = ("src", "originalSrc", "alphaMask")

#: Image layer keys that hold an alpha mask, which must keep its alpha channel.
MASK_KEYS: tuple[str, ...] = ("alphaMask",)

#: Accepted image types and their file extensions. SVG is refused: it can
#: carry scripts.
CONTENT_TYPES: dict[str, str] = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
    "image/gif": "gif",
}

#: Accepted types of an alpha mask: those that carry an alpha channel.
MASK_TYPES: tuple[str, ...] = ("image/png", "image/webp")

#: Names some producers use for an accepted type.
ALIASES: dict[str, str] = {"image/jpg": "image/jpeg"}

SHA256 = re.compile(r"^[0-9a-f]{64}$")

#: A URL of an asset of some content item: optional scheme and host, the
#: item's path, the view and the hash.
ASSET_URL = re.compile(
    r"^(?:[A-Za-z][A-Za-z0-9+.-]*:)?(?://[^/?#]*)?"
    r"(?P<path>/[^?#]*?)/" + re.escape(ASSET_VIEW) + r"/(?P<sha>[0-9a-f]{64})/?$"
)

#: Prefixes of URLs kept as they are.
URL_PREFIXES: tuple[str, ...] = ("http://", "https://", "/")


class InvalidAsset(ValueError):
    """A picture of a design cannot be accepted."""

    def __init__(self, message: Any) -> None:
        """Keep the translatable message.

        :param message: A message id from ``_()``.
        """
        super().__init__(message)
        self.message = message


class AssetTooLarge(InvalidAsset):
    """A picture is larger than ``max_asset_size``."""


def sniff(data: bytes) -> str | None:
    """Return the image type of file contents.

    :param data: File contents.
    :returns: One of :data:`CONTENT_TYPES`, or ``None``.
    """
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data[:6] in (b"GIF87a", b"GIF89a"):
        return "image/gif"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


def decode_data_url(value: str, limit: int, mask: bool = False) -> tuple[bytes, str]:
    """Decode an image ``data:`` URL.

    :param value: ``data:image/<type>;base64,<data>``.
    :param limit: Largest size accepted, in bytes.
    :param mask: Accept only the types of an alpha mask, PNG and WebP.
    :returns: The file contents and their content type.
    :raises AssetTooLarge: When the image is larger than ``limit``.
    :raises InvalidAsset: When the URL is malformed, not base64, of a type
        other than PNG, JPEG, WebP or GIF (PNG or WebP for a mask), or when
        the data is not an image of the declared type.
    """
    header, sep, encoded = value.partition(",")
    if not header.startswith("data:") or not sep:
        raise InvalidAsset(_("The image is not a data URL."))
    params = header[len("data:") :].split(";")
    content_type = params[0].strip().lower()
    content_type = ALIASES.get(content_type, content_type)
    if content_type not in CONTENT_TYPES:
        raise InvalidAsset(
            _(
                "Unsupported image type ${type}: use PNG, JPEG, WebP or GIF.",
                mapping={"type": content_type or "?"},
            )
        )
    if mask and content_type not in MASK_TYPES:
        raise InvalidAsset(
            _(
                "Unsupported mask type ${type}: use PNG or WebP.",
                mapping={"type": content_type},
            )
        )
    if "base64" not in (param.strip().lower() for param in params[1:]):
        raise InvalidAsset(_("The image data URL must be base64 encoded."))
    encoded = "".join(encoded.split())
    # Three bytes per four characters: refuse before decoding a huge string.
    if len(encoded) // 4 * 3 > limit + 3:
        raise AssetTooLarge(_("The image is too large."))
    encoded += "=" * (-len(encoded) % 4)
    try:
        data = base64.b64decode(encoded, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise InvalidAsset(_("The image data is not valid base64.")) from exc
    if len(data) > limit:
        raise AssetTooLarge(_("The image is too large."))
    if sniff(data) != content_type:
        raise InvalidAsset(
            _(
                "The image data is not a ${type} image.",
                mapping={"type": content_type},
            )
        )
    return data, content_type


def image_sources(design: Any) -> Iterator[tuple[dict[str, Any], str]]:
    """Iterate over the pictures of a design.

    :param design: A design, possibly invalid.
    :returns: ``(layer, key)`` for each string ``src``, ``originalSrc`` or
        ``alphaMask`` of an image layer.
    """
    layers = design.get("layers") if isinstance(design, dict) else None
    for layer in layers if isinstance(layers, list) else []:
        if not isinstance(layer, dict) or layer.get("type") != "image":
            continue
        for key in SOURCE_KEYS:
            if isinstance(layer.get(key), str):
                yield layer, key


def asset_storage(context: Any, create: bool = False) -> Any:
    """Return the assets of a content item.

    :param context: The content item.
    :param create: Create the storage when it does not exist.
    :returns: An OOBTree of NamedBlobImage by SHA-256, or ``None`` when the
        item has none (or cannot be annotated) and ``create`` is false.
    """
    annotations = IAnnotations(context, None)
    if annotations is None:
        return None
    storage = annotations.get(ASSETS_KEY)
    if storage is None and create:
        storage = annotations[ASSETS_KEY] = OOBTree()
    return storage


def asset_type(storage: Any, sha: str) -> str | None:
    """Return the content type of a stored asset.

    :param storage: The assets of a content item, or ``None``.
    :param sha: The asset's SHA-256.
    :returns: Its content type, or ``None`` when it is not stored.
    """
    asset = storage.get(sha) if storage is not None else None
    return asset.contentType if asset is not None else None


def own_paths(context: Any) -> set[str]:
    """Return the paths under which a content item may be addressed.

    :param context: The content item.
    :returns: The path of its absolute URL, and its path relative to the site.
    """
    portal_path = api.portal.get().getPhysicalPath()
    relative = context.getPhysicalPath()[len(portal_path) :]
    absolute = urlparse(context.absolute_url()).path
    return {absolute.rstrip("/"), "/" + "/".join(relative)}


def own_asset(context: Any, value: str) -> str | None:
    """Return the hash of a URL of one of this item's assets.

    The host is ignored, since the frontend may serve the site from another
    one, and a ``++api++`` segment is dropped.

    :param context: The content item.
    :param value: A URL, absolute or site relative.
    :returns: The SHA-256, or ``None`` when the URL is not of this item's
        asset view.
    """
    match = ASSET_URL.match(value)
    if match is None:
        return None
    segments = [
        segment
        for segment in unquote(match["path"]).split("/")
        if segment and segment != "++api++"
    ]
    path = "/" + "/".join(segments)
    return match["sha"] if path in own_paths(context) else None


def reference(context: Any, value: str) -> str | None:
    """Return the hash an asset reference or URL points to.

    :param context: The content item, or ``None`` to recognize only
        ``asset:`` references.
    :param value: A picture of a layer.
    :returns: The SHA-256, or ``None`` when ``value`` is neither.
    """
    if value.startswith(ASSET_PREFIX):
        return value[len(ASSET_PREFIX) :]
    if context is None:
        return None
    return own_asset(context, value)


def to_references(context: Any, design: Any) -> Any:
    """Replace the URLs of this item's assets by references.

    :param context: The content item.
    :param design: A design.
    :returns: A copy of the design; data URLs and other URLs are kept.
    """
    result = copy.deepcopy(design)
    for layer, key in image_sources(result):
        sha = own_asset(context, layer[key])
        if sha is not None:
            layer[key] = ASSET_PREFIX + sha
    return result


def prepare(
    context: Any, design: Any
) -> tuple[dict[str, Any], dict[str, tuple[bytes, str]]]:
    """Check the pictures of a design and replace them by references.

    :param context: The content item the design belongs to, or ``None`` to
        check a design on its own (references are then not checked).
    :param design: A design valid against the schema.
    :returns: A copy of the design where data URLs and URLs of this item's
        assets are ``asset:`` references, and the decoded data URLs by hash
        with their content type.
    :raises InvalidAsset: For a data URL that cannot be accepted, a
        reference to an asset this item does not have, an alpha mask that
        refers to an asset other than PNG or WebP, or a URL that is neither
        ``http(s)`` nor site relative.
    """
    result = copy.deepcopy(design)
    limit = max_asset_bytes()
    new: dict[str, tuple[bytes, str]] = {}
    for layer, key in image_sources(result):
        if layer[key].startswith("data:"):
            data, content_type = decode_data_url(
                layer[key], limit, mask=key in MASK_KEYS
            )
            digest = hashlib.sha256(data).hexdigest()
            new.setdefault(digest, (data, content_type))
            layer[key] = ASSET_PREFIX + digest
    storage = asset_storage(context) if context is not None else None
    for layer, key in image_sources(result):
        value = layer[key]
        sha = reference(context, value)
        if sha is None:
            if not value.startswith(URL_PREFIXES):
                raise InvalidAsset(
                    _(
                        "Unsupported image source in layer ${layer}: use a "
                        "PNG, JPEG, WebP or GIF data URL, or an http(s) URL.",
                        mapping={"layer": layer.get("id", "?")},
                    )
                )
            continue
        known = sha in new or (storage is not None and sha in storage)
        if not SHA256.match(sha) or (context is not None and not known):
            raise InvalidAsset(
                _(
                    "Unknown image ${sha} in layer ${layer}.",
                    mapping={"sha": sha, "layer": layer.get("id", "?")},
                )
            )
        if key in MASK_KEYS:
            mask_type: str | None = (
                new[sha][1] if sha in new else asset_type(storage, sha)
            )
            if mask_type not in (None, *MASK_TYPES):
                raise InvalidAsset(
                    _(
                        "The alpha mask of layer ${layer} must be a PNG or "
                        "WebP image.",
                        mapping={"layer": layer.get("id", "?")},
                    )
                )
        layer[key] = ASSET_PREFIX + sha
    return result, new


def referenced(design: Any) -> set[str]:
    """Return the hashes a stored design refers to.

    :param design: A stored design.
    :returns: The SHA-256 of every ``asset:`` reference.
    """
    return {
        layer[key][len(ASSET_PREFIX) :]
        for layer, key in image_sources(design)
        if layer[key].startswith(ASSET_PREFIX)
    }


def load_design(context: Any) -> dict[str, Any] | None:
    """Return the stored design of a content item.

    :param context: The content item.
    :returns: A copy of the design, with ``asset:`` references, or ``None``.
    """
    annotations = IAnnotations(context, None)
    design = annotations.get(DESIGN_KEY) if annotations is not None else None
    return copy.deepcopy(design) if design is not None else None


def store_design(context: Any, design: Any) -> None:
    """Store a design and its pictures; drop pictures no longer used.

    :param context: The content item.
    :param design: A design valid against the schema, or ``None`` to remove
        the design and every asset.
    :raises InvalidAsset: As :func:`prepare`.
    """
    annotations = IAnnotations(context)
    if design is None:
        annotations.pop(DESIGN_KEY, None)
        annotations.pop(ASSETS_KEY, None)
        return
    prepared, new = prepare(context, design)
    storage = asset_storage(context, create=True)
    for sha, (data, content_type) in new.items():
        if sha not in storage:
            storage[sha] = NamedBlobImage(
                data=data,
                contentType=content_type,
                filename=f"{sha}.{CONTENT_TYPES[content_type]}",
            )
    used = referenced(prepared)
    for sha in [sha for sha in storage if sha not in used]:
        del storage[sha]
    if not len(storage):
        del annotations[ASSETS_KEY]
    annotations[DESIGN_KEY] = prepared


def asset_url(context: Any, sha: str) -> str:
    """Return the URL of a stored asset.

    :param context: The content item.
    :param sha: The asset's SHA-256.
    :returns: ``<item URL>/@@image-design-asset/<sha>``.
    """
    return f"{context.absolute_url()}/{ASSET_VIEW}/{sha}"


def to_urls(context: Any, design: Any) -> Any:
    """Replace references by asset URLs.

    :param context: The content item.
    :param design: A stored design.
    :returns: A copy of the design for the REST API.
    """
    result = copy.deepcopy(design)
    for layer, key in image_sources(result):
        if layer[key].startswith(ASSET_PREFIX):
            layer[key] = asset_url(context, layer[key][len(ASSET_PREFIX) :])
    return result
