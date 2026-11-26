from collective.imageeditor.interfaces import IBrowserLayer
from collective.imageeditor.testing import FUNCTIONAL_TESTING
from collective.imageeditor.testing import INTEGRATION_TESTING
from collective.imageeditor.utils import background
from plone import api
from pytest_plone import fixtures_factory
from types import ModuleType
from typing import Any
from zope.interface import alsoProvides

import os
import pytest
import sys


# Compile .po files when the layers register translations, so tests see the
# catalogs as edited rather than a stale .mo.
os.environ.setdefault("zope_i18n_compile_mo_files", "true")

pytest_plugins = ["pytest_plone"]


globals().update(
    fixtures_factory((
        (FUNCTIONAL_TESTING, "functional"),
        (INTEGRATION_TESTING, "integration"),
    ))
)


@pytest.fixture
def layer_request(http_request) -> Any:
    """The integration request, with the add-on's browser layer."""
    alsoProvides(http_request, IBrowserLayer)
    return http_request


@pytest.fixture
def image(portal) -> Any:
    """An Image item in the integration portal."""
    with api.env.adopt_roles(["Manager"]):
        return api.content.create(
            container=portal, type="Image", id="image", title="Image"
        )


@pytest.fixture
def registry_settings() -> Any:
    """Return a setter of ``collective.imageeditor`` registry records."""

    def func(**values: Any) -> None:
        for name, value in values.items():
            api.portal.set_registry_record(f"collective.imageeditor.{name}", value)

    return func


def _clear_engine_caches() -> None:
    background.engine_available.cache_clear()
    background.session.cache_clear()


@pytest.fixture
def fake_rembg(monkeypatch) -> ModuleType:
    """Install a fake ``rembg`` module.

    ``remove`` returns a fixed PNG and records its calls in ``calls``; set
    ``error`` to make it raise.
    """
    from . import image_bytes

    module = ModuleType("rembg")
    module.calls = []
    module.error = None
    module.result = image_bytes("PNG", "blue")

    def new_session(model_name: str) -> str:
        return f"session:{model_name}"

    def remove(data: bytes, session: Any = None) -> bytes:
        module.calls.append((data, session))
        if module.error is not None:
            raise module.error
        return module.result

    module.new_session = new_session
    module.remove = remove
    monkeypatch.setitem(sys.modules, "rembg", module)
    _clear_engine_caches()
    yield module
    _clear_engine_caches()


@pytest.fixture
def no_rembg(monkeypatch) -> None:
    """Make ``import rembg`` fail."""
    monkeypatch.setitem(sys.modules, "rembg", None)
    _clear_engine_caches()
    yield
    _clear_engine_caches()
