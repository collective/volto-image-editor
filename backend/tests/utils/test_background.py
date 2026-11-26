from collective.imageeditor.utils import background

import sys


class TestEngineAvailable:
    def test_missing(self, no_rembg):
        assert background.engine_available() is False

    def test_exits(self, monkeypatch, no_rembg):
        """Some rembg releases exit when onnxruntime is missing."""

        class Finder:
            def find_spec(self, name, path=None, target=None):
                # Only ``import rembg`` runs while the finder is installed.
                raise SystemExit(1)

        monkeypatch.delitem(sys.modules, "rembg")
        monkeypatch.setattr(sys, "meta_path", [Finder(), *sys.meta_path])
        assert background.engine_available() is False

    def test_available(self, fake_rembg):
        assert background.engine_available() is True

    def test_cached(self, fake_rembg, monkeypatch):
        assert background.engine_available() is True
        monkeypatch.setitem(sys.modules, "rembg", None)
        assert background.engine_available() is True


class TestRemoveBackground:
    def test_remove(self, fake_rembg):
        assert background.remove_background(b"data") == fake_rembg.result
        assert background.remove_background(b"more") == fake_rembg.result
        assert fake_rembg.calls == [
            (b"data", "session:u2net"),
            (b"more", "session:u2net"),
        ]

    def test_model(self, fake_rembg, monkeypatch):
        monkeypatch.setenv("COLLECTIVE_IMAGEEDITOR_REMBG_MODEL", "isnet-general-use")
        background.remove_background(b"data")
        assert fake_rembg.calls == [(b"data", "session:isnet-general-use")]
