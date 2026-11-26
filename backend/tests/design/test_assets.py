from .. import data_url
from .. import image_bytes
from .. import make_design
from collective.imageeditor.design import assets
from collective.imageeditor.design.assets import AssetTooLarge
from collective.imageeditor.design.assets import InvalidAsset
from plone.namedfile.file import NamedBlobImage
from zope.annotation.interfaces import IAnnotations

import hashlib
import pytest


PNG = image_bytes("PNG", "red")
PNG_SHA = hashlib.sha256(PNG).hexdigest()
OTHER = image_bytes("PNG", "green")
OTHER_SHA = hashlib.sha256(OTHER).hexdigest()
JPEG = image_bytes("JPEG", "blue")
JPEG_SHA = hashlib.sha256(JPEG).hexdigest()
MASK = image_bytes("PNG", (0, 0, 0, 0))
MASK_SHA = hashlib.sha256(MASK).hexdigest()
SVG = b'<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'


def message(exc: pytest.ExceptionInfo) -> str:
    """Interpolate the message of an InvalidAsset."""
    from zope.i18n import translate

    return translate(exc.value.message)


class TestSniff:
    @pytest.mark.parametrize(
        "fmt,expected",
        [
            ("PNG", "image/png"),
            ("JPEG", "image/jpeg"),
            ("GIF", "image/gif"),
            ("WEBP", "image/webp"),
        ],
    )
    def test_formats(self, fmt, expected):
        assert assets.sniff(image_bytes(fmt)) == expected

    @pytest.mark.parametrize("data", [SVG, b"", b"RIFF0000WAVE"])
    def test_unknown(self, data):
        assert assets.sniff(data) is None


class TestDecodeDataUrl:
    @pytest.mark.parametrize(
        "fmt,content_type",
        [
            ("PNG", "image/png"),
            ("JPEG", "image/jpeg"),
            ("GIF", "image/gif"),
            ("WEBP", "image/webp"),
        ],
    )
    def test_formats(self, fmt, content_type):
        data = image_bytes(fmt)
        assert assets.decode_data_url(data_url(data, content_type), 10**6) == (
            data,
            content_type,
        )

    def test_jpg_alias(self):
        data = image_bytes("JPEG")
        result = assets.decode_data_url(data_url(data, "image/jpg"), 10**6)
        assert result == (data, "image/jpeg")

    def test_whitespace_and_missing_padding(self):
        encoded = data_url(PNG).rstrip("=")
        encoded = encoded[:40] + "\n " + encoded[40:]
        assert assets.decode_data_url(encoded, 10**6) == (PNG, "image/png")

    def test_parameters(self):
        value = data_url(PNG).replace(";base64", ";name=a.png;base64")
        assert assets.decode_data_url(value, 10**6) == (PNG, "image/png")

    @pytest.mark.parametrize(
        "value,expected",
        [
            ("https://example.org/a.png", "The image is not a data URL."),
            ("data:image/png;base64", "The image is not a data URL."),
            (
                data_url(SVG, "image/svg+xml"),
                "Unsupported image type image/svg+xml: use PNG, JPEG, WebP or GIF.",
            ),
            (
                "data:,abc",
                "Unsupported image type ?: use PNG, JPEG, WebP or GIF.",
            ),
            (
                "data:text/html;base64,PGgxPg==",
                "Unsupported image type text/html: use PNG, JPEG, WebP or GIF.",
            ),
            ("data:image/png,rawdata", "The image data URL must be base64 encoded."),
            ("data:image/png;base64,!!!!", "The image data is not valid base64."),
            (
                data_url(image_bytes("JPEG"), "image/png"),
                "The image data is not a image/png image.",
            ),
            (
                data_url(SVG, "image/png"),
                "The image data is not a image/png image.",
            ),
        ],
    )
    def test_invalid(self, value, expected):
        with pytest.raises(InvalidAsset) as exc:
            assets.decode_data_url(value, 10**6)
        assert not isinstance(exc.value, AssetTooLarge)
        assert message(exc) == expected

    def test_too_large_before_decoding(self):
        with pytest.raises(AssetTooLarge) as exc:
            assets.decode_data_url(data_url(PNG), len(PNG) // 2)
        assert message(exc) == "The image is too large."

    def test_too_large_after_decoding(self):
        """The estimate lets a few bytes through; the decoded size decides."""
        with pytest.raises(AssetTooLarge):
            assets.decode_data_url(data_url(PNG), len(PNG) - 1)

    def test_exact_limit(self):
        assert assets.decode_data_url(data_url(PNG), len(PNG))[0] == PNG

    @pytest.mark.parametrize(
        "fmt,content_type", [("PNG", "image/png"), ("WEBP", "image/webp")]
    )
    def test_mask_formats(self, fmt, content_type):
        data = image_bytes(fmt)
        value = data_url(data, content_type)
        assert assets.decode_data_url(value, 10**6, mask=True) == (data, content_type)

    @pytest.mark.parametrize(
        "value,expected",
        [
            (
                data_url(JPEG, "image/jpeg"),
                "Unsupported mask type image/jpeg: use PNG or WebP.",
            ),
            (
                data_url(JPEG, "image/jpg"),
                "Unsupported mask type image/jpeg: use PNG or WebP.",
            ),
            (
                data_url(image_bytes("GIF"), "image/gif"),
                "Unsupported mask type image/gif: use PNG or WebP.",
            ),
            (
                data_url(SVG, "image/svg+xml"),
                "Unsupported image type image/svg+xml: use PNG, JPEG, WebP or GIF.",
            ),
            (
                data_url(JPEG, "image/png"),
                "The image data is not a image/png image.",
            ),
        ],
    )
    def test_mask_invalid(self, value, expected):
        with pytest.raises(InvalidAsset) as exc:
            assets.decode_data_url(value, 10**6, mask=True)
        assert message(exc) == expected


class TestImageSources:
    @pytest.mark.parametrize(
        "value",
        [
            None,
            [],
            {"layers": "nope"},
            {"layers": ["nope", {"type": "text", "src": "x"}]},
            {"layers": [{"type": "image", "src": 1}]},
        ],
    )
    def test_nothing(self, value):
        assert list(assets.image_sources(value)) == []

    def test_sources(self):
        value = make_design("a", ("b", "c"), ("d", None, "e"), ("f", "g", "h"))
        assert [(layer[key], key) for layer, key in assets.image_sources(value)] == [
            ("a", "src"),
            ("b", "src"),
            ("c", "originalSrc"),
            ("d", "src"),
            ("e", "alphaMask"),
            ("f", "src"),
            ("g", "originalSrc"),
            ("h", "alphaMask"),
        ]


class TestPrepareWithoutContext:
    @pytest.fixture(autouse=True)
    def _setup(self, portal):
        self.portal = portal

    def test_data_url(self):
        value = make_design((data_url(PNG), data_url(PNG)), data_url(OTHER))
        prepared, new = assets.prepare(None, value)
        assert prepared["layers"][0]["src"] == f"asset:{PNG_SHA}"
        assert prepared["layers"][0]["originalSrc"] == f"asset:{PNG_SHA}"
        assert prepared["layers"][1]["src"] == f"asset:{OTHER_SHA}"
        assert new == {PNG_SHA: (PNG, "image/png"), OTHER_SHA: (OTHER, "image/png")}
        # The input is not changed.
        assert value["layers"][0]["src"].startswith("data:")

    @pytest.mark.parametrize(
        "src",
        [
            "https://example.org/a.png",
            "http://example.org/a.png",
            "/site/a.png",
            "//cdn.example.org/a.png",
            f"asset:{PNG_SHA}",
        ],
    )
    def test_kept(self, src):
        prepared, new = assets.prepare(None, make_design(src))
        assert prepared["layers"][0]["src"] == src
        assert new == {}

    @pytest.mark.parametrize(
        "src", ["javascript:alert(1)", "blob:https://example.org/x", "a.png", ""]
    )
    def test_unsupported_source(self, src):
        with pytest.raises(InvalidAsset) as exc:
            assets.prepare(None, make_design(src))
        assert message(exc) == (
            "Unsupported image source in layer image-0: use a PNG, JPEG, WebP "
            "or GIF data URL, or an http(s) URL."
        )

    def test_alpha_mask(self):
        value = make_design(
            (data_url(PNG), None, data_url(MASK)),
            (data_url(OTHER), None, data_url(PNG)),
        )
        prepared, new = assets.prepare(None, value)
        assert prepared["layers"][0]["alphaMask"] == f"asset:{MASK_SHA}"
        # The same picture as a source and as a mask is one asset.
        assert prepared["layers"][1]["alphaMask"] == f"asset:{PNG_SHA}"
        assert set(new) == {PNG_SHA, OTHER_SHA, MASK_SHA}

    def test_alpha_mask_webp(self):
        webp = image_bytes("WEBP")
        sha = hashlib.sha256(webp).hexdigest()
        value = make_design((data_url(PNG), None, data_url(webp, "image/webp")))
        prepared, new = assets.prepare(None, value)
        assert prepared["layers"][0]["alphaMask"] == f"asset:{sha}"
        assert new[sha] == (webp, "image/webp")

    @pytest.mark.parametrize(
        "mask",
        [
            "https://example.org/mask.png",
            "/site/mask.png",
            f"asset:{PNG_SHA}",
            f"asset:{JPEG_SHA}",
        ],
    )
    def test_alpha_mask_kept(self, mask):
        """Without an item, the type of a referenced asset is not known."""
        prepared, _ = assets.prepare(None, make_design((data_url(PNG), None, mask)))
        assert prepared["layers"][0]["alphaMask"] == mask

    def test_alpha_mask_jpeg(self):
        value = make_design((data_url(PNG), None, data_url(JPEG, "image/jpeg")))
        with pytest.raises(InvalidAsset) as exc:
            assets.prepare(None, value)
        assert message(exc) == "Unsupported mask type image/jpeg: use PNG or WebP."

    def test_alpha_mask_refers_to_new_jpeg(self):
        """A mask may not refer to a JPEG sent as the source of a layer."""
        value = make_design(
            data_url(JPEG, "image/jpeg"), (data_url(PNG), None, f"asset:{JPEG_SHA}")
        )
        with pytest.raises(InvalidAsset) as exc:
            assets.prepare(None, value)
        assert message(exc) == (
            "The alpha mask of layer image-1 must be a PNG or WebP image."
        )

    @pytest.mark.parametrize("mask", ["javascript:alert(1)", "blob:x", ""])
    def test_alpha_mask_unsupported_source(self, mask):
        with pytest.raises(InvalidAsset) as exc:
            assets.prepare(None, make_design((data_url(PNG), None, mask)))
        assert message(exc).startswith("Unsupported image source in layer image-0")

    def test_malformed_reference(self):
        with pytest.raises(InvalidAsset) as exc:
            assets.prepare(None, make_design("asset:nope"))
        assert message(exc) == "Unknown image nope in layer image-0."

    def test_svg(self):
        with pytest.raises(InvalidAsset):
            assets.prepare(None, make_design(data_url(SVG, "image/svg+xml")))

    def test_too_large(self, registry_settings):
        registry_settings(max_asset_size=1)
        big = b"\x89PNG\r\n\x1a\n" + b"\0" * (1024 * 1024)
        with pytest.raises(AssetTooLarge):
            assets.prepare(None, make_design(data_url(big)))


class TestStoreDesign:
    @pytest.fixture(autouse=True)
    def _setup(self, portal, image):
        self.portal = portal
        self.image = image

    def storage(self):
        return assets.asset_storage(self.image)

    def test_stores_data_urls(self):
        assets.store_design(self.image, make_design(data_url(PNG), data_url(PNG)))
        stored = assets.load_design(self.image)
        assert [layer.get("src") for layer in stored["layers"][:2]] == [
            f"asset:{PNG_SHA}",
            f"asset:{PNG_SHA}",
        ]
        storage = self.storage()
        assert list(storage.keys()) == [PNG_SHA]
        blob = storage[PNG_SHA]
        assert isinstance(blob, NamedBlobImage)
        assert blob.data == PNG
        assert blob.contentType == "image/png"
        assert blob.filename == f"{PNG_SHA}.png"

    @pytest.mark.parametrize(
        "fmt,content_type,extension",
        [
            ("JPEG", "image/jpeg", "jpg"),
            ("GIF", "image/gif", "gif"),
            ("WEBP", "image/webp", "webp"),
        ],
    )
    def test_formats(self, fmt, content_type, extension):
        data = image_bytes(fmt)
        sha = hashlib.sha256(data).hexdigest()
        assets.store_design(self.image, make_design(data_url(data, content_type)))
        blob = self.storage()[sha]
        assert blob.contentType == content_type
        assert blob.filename == f"{sha}.{extension}"

    def test_original_src(self):
        assets.store_design(self.image, make_design((data_url(OTHER), data_url(PNG))))
        layer = assets.load_design(self.image)["layers"][0]
        assert layer["src"] == f"asset:{OTHER_SHA}"
        assert layer["originalSrc"] == f"asset:{PNG_SHA}"
        assert set(self.storage().keys()) == {PNG_SHA, OTHER_SHA}

    def test_alpha_mask(self):
        assets.store_design(
            self.image, make_design((data_url(OTHER), data_url(PNG), data_url(MASK)))
        )
        layer = assets.load_design(self.image)["layers"][0]
        assert layer["src"] == f"asset:{OTHER_SHA}"
        assert layer["originalSrc"] == f"asset:{PNG_SHA}"
        assert layer["alphaMask"] == f"asset:{MASK_SHA}"
        blob = self.storage()[MASK_SHA]
        assert blob.data == MASK
        assert blob.contentType == "image/png"
        assert blob.filename == f"{MASK_SHA}.png"
        assert set(self.storage().keys()) == {PNG_SHA, OTHER_SHA, MASK_SHA}

    def test_alpha_mask_webp(self):
        webp = image_bytes("WEBP", (0, 0, 0, 128))
        sha = hashlib.sha256(webp).hexdigest()
        mask = data_url(webp, "image/webp")
        assets.store_design(self.image, make_design((data_url(PNG), None, mask)))
        blob = self.storage()[sha]
        assert blob.contentType == "image/webp"
        assert blob.filename == f"{sha}.webp"

    def test_alpha_mask_shares_source_asset(self):
        """The same picture as a source and as a mask is stored once."""
        assets.store_design(
            self.image, make_design((data_url(PNG), None, data_url(PNG)))
        )
        layer = assets.load_design(self.image)["layers"][0]
        assert layer["src"] == layer["alphaMask"] == f"asset:{PNG_SHA}"
        assert list(self.storage().keys()) == [PNG_SHA]

    def test_alpha_mask_garbage_collection(self):
        assets.store_design(
            self.image, make_design((data_url(PNG), None, data_url(MASK)))
        )
        assets.store_design(self.image, make_design(f"asset:{PNG_SHA}"))
        assert "alphaMask" not in assets.load_design(self.image)["layers"][0]
        assert list(self.storage().keys()) == [PNG_SHA]

    def test_alpha_mask_kept_while_used(self):
        """Dropping the source keeps the asset the mask still uses."""
        assets.store_design(
            self.image, make_design((data_url(OTHER), None, data_url(MASK)))
        )
        assets.store_design(
            self.image,
            make_design(("https://example.org/a.png", None, f"asset:{MASK_SHA}")),
        )
        assert list(self.storage().keys()) == [MASK_SHA]

    def test_alpha_mask_reference_to_stored_png(self):
        assets.store_design(self.image, make_design(data_url(PNG)))
        value = make_design(("https://example.org/a.png", None, f"asset:{PNG_SHA}"))
        assets.store_design(self.image, value)
        layer = assets.load_design(self.image)["layers"][0]
        assert layer["alphaMask"] == f"asset:{PNG_SHA}"

    def test_alpha_mask_reference_to_stored_jpeg(self):
        assets.store_design(self.image, make_design(data_url(JPEG, "image/jpeg")))
        value = make_design((f"asset:{JPEG_SHA}", None, f"asset:{JPEG_SHA}"))
        with pytest.raises(InvalidAsset) as exc:
            assets.store_design(self.image, value)
        assert message(exc) == (
            "The alpha mask of layer image-0 must be a PNG or WebP image."
        )
        url = f"/image/@@image-design-asset/{JPEG_SHA}"
        with pytest.raises(InvalidAsset):
            assets.store_design(self.image, make_design((data_url(PNG), None, url)))
        assert "alphaMask" not in assets.load_design(self.image)["layers"][0]

    def test_alpha_mask_unknown_reference(self):
        value = make_design((data_url(PNG), None, f"asset:{MASK_SHA}"))
        with pytest.raises(InvalidAsset) as exc:
            assets.store_design(self.image, value)
        assert message(exc) == f"Unknown image {MASK_SHA} in layer image-0."

    @pytest.mark.parametrize(
        "url",
        [
            "http://nohost/plone/image/@@image-design-asset/{sha}",
            "http://localhost:3000/++api++/image/@@image-design-asset/{sha}",
            "/image/@@image-design-asset/{sha}",
        ],
    )
    def test_alpha_mask_own_urls(self, url):
        assets.store_design(
            self.image, make_design((data_url(PNG), None, data_url(MASK)))
        )
        value = make_design((f"asset:{PNG_SHA}", None, url.format(sha=MASK_SHA)))
        assets.store_design(self.image, value)
        layer = assets.load_design(self.image)["layers"][0]
        assert layer["alphaMask"] == f"asset:{MASK_SHA}"
        assert set(self.storage().keys()) == {PNG_SHA, MASK_SHA}

    def test_alpha_mask_other_url(self):
        url = f"http://nohost/plone/other/@@image-design-asset/{MASK_SHA}"
        assets.store_design(self.image, make_design((data_url(PNG), None, url)))
        assert assets.load_design(self.image)["layers"][0]["alphaMask"] == url
        assert list(self.storage().keys()) == [PNG_SHA]

    def test_garbage_collection(self):
        assets.store_design(self.image, make_design(data_url(PNG), data_url(OTHER)))
        assets.store_design(self.image, make_design(f"asset:{OTHER_SHA}"))
        assert list(self.storage().keys()) == [OTHER_SHA]

    def test_no_pictures_left(self):
        assets.store_design(self.image, make_design(data_url(PNG)))
        assets.store_design(self.image, make_design("https://example.org/a.png"))
        assert self.storage() is None
        assert assets.ASSETS_KEY not in IAnnotations(self.image)

    def test_same_blob_kept(self):
        assets.store_design(self.image, make_design(data_url(PNG)))
        blob = self.storage()[PNG_SHA]
        assets.store_design(self.image, make_design(data_url(PNG), data_url(OTHER)))
        assert self.storage()[PNG_SHA] is blob

    def test_clear(self):
        assets.store_design(self.image, make_design(data_url(PNG)))
        assets.store_design(self.image, None)
        assert assets.load_design(self.image) is None
        assert self.storage() is None
        # Clearing twice is harmless.
        assets.store_design(self.image, None)

    def test_unknown_reference(self):
        with pytest.raises(InvalidAsset) as exc:
            assets.store_design(self.image, make_design(f"asset:{PNG_SHA}"))
        assert message(exc) == f"Unknown image {PNG_SHA} in layer image-0."
        assert assets.load_design(self.image) is None

    def test_reference_to_new_data_url(self):
        """A reference may point to a picture sent in the same design."""
        value = make_design(f"asset:{PNG_SHA}", data_url(PNG))
        assets.store_design(self.image, value)
        assert list(self.storage().keys()) == [PNG_SHA]

    @pytest.mark.parametrize(
        "url",
        [
            "http://nohost/plone/image/@@image-design-asset/{sha}",
            "http://localhost:3000/image/@@image-design-asset/{sha}",
            "http://nohost/plone/++api++/image/@@image-design-asset/{sha}",
            "/image/@@image-design-asset/{sha}",
            "/++api++/image/@@image-design-asset/{sha}",
            "/plone/image/@@image-design-asset/{sha}/",
        ],
    )
    def test_own_urls(self, url):
        assets.store_design(self.image, make_design(data_url(PNG)))
        assets.store_design(self.image, make_design(url.format(sha=PNG_SHA)))
        assert assets.load_design(self.image)["layers"][0]["src"] == (
            f"asset:{PNG_SHA}"
        )
        assert list(self.storage().keys()) == [PNG_SHA]

    def test_unknown_own_url(self):
        url = f"/image/@@image-design-asset/{PNG_SHA}"
        with pytest.raises(InvalidAsset):
            assets.store_design(self.image, make_design(url))

    def test_other_item_url(self):
        """A URL of another item's asset is kept as a URL."""
        url = f"http://nohost/plone/other/@@image-design-asset/{PNG_SHA}"
        assets.store_design(self.image, make_design(url))
        assert assets.load_design(self.image)["layers"][0]["src"] == url
        assert self.storage() is None

    def test_load_is_a_copy(self):
        assets.store_design(self.image, make_design(data_url(PNG)))
        assets.load_design(self.image)["layers"].clear()
        assert len(assets.load_design(self.image)["layers"]) == 3

    def test_urls(self):
        assets.store_design(
            self.image, make_design(data_url(PNG), "https://example.org/a.png")
        )
        stored = assets.load_design(self.image)
        result = assets.to_urls(self.image, stored)
        url = f"{self.image.absolute_url()}/@@image-design-asset/{PNG_SHA}"
        assert result["layers"][0]["src"] == url
        assert result["layers"][1]["src"] == "https://example.org/a.png"
        assert assets.to_references(self.image, result) == stored

    def test_alpha_mask_urls(self):
        assets.store_design(
            self.image,
            make_design(
                (data_url(PNG), data_url(OTHER), data_url(MASK)),
                ("https://example.org/a.png", None, "https://example.org/m.png"),
            ),
        )
        stored = assets.load_design(self.image)
        result = assets.to_urls(self.image, stored)
        base = f"{self.image.absolute_url()}/@@image-design-asset"
        assert result["layers"][0]["src"] == f"{base}/{PNG_SHA}"
        assert result["layers"][0]["originalSrc"] == f"{base}/{OTHER_SHA}"
        assert result["layers"][0]["alphaMask"] == f"{base}/{MASK_SHA}"
        assert result["layers"][1]["alphaMask"] == "https://example.org/m.png"
        assert assets.to_references(self.image, result) == stored


class TestNotAnnotatable:
    def test_storage(self):
        assert assets.asset_storage(object()) is None

    def test_load(self):
        assert assets.load_design(object()) is None
