"""The wheel carries the data files the add-on needs at runtime."""

from pathlib import Path

import pytest
import shutil
import subprocess
import zipfile


BACKEND = Path(__file__).parent.parent

REQUIRED: tuple[str, ...] = (
    "collective/imageeditor/py.typed",
    "collective/imageeditor/configure.zcml",
    "collective/imageeditor/design/schema.json",
    "collective/imageeditor/profiles/default/metadata.xml",
    "collective/imageeditor/profiles/default/types/Image.xml",
    "collective/imageeditor/profiles/uninstall/types/Image.xml",
    "collective/imageeditor/locales/collective.imageeditor.pot",
    "collective/imageeditor/locales/pt_BR/LC_MESSAGES/collective.imageeditor.po",
)


@pytest.fixture(scope="module")
def wheel_names(tmp_path_factory) -> set[str]:
    """Build the wheel once and return its member names."""
    uv = shutil.which("uv")
    assert uv is not None, "uv is needed to build the wheel"
    out = tmp_path_factory.mktemp("dist")
    subprocess.run(  # noqa: S603 - fixed command, no user input
        [uv, "build", "--wheel", "--out-dir", str(out), str(BACKEND)],
        check=True,
        capture_output=True,
    )
    (wheel,) = out.glob("*.whl")
    with zipfile.ZipFile(wheel) as archive:
        return set(archive.namelist())


@pytest.mark.parametrize("member", REQUIRED)
def test_member(wheel_names: set[str], member: str):
    assert member in wheel_names
