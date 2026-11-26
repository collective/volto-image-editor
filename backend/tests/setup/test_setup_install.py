from . import BEHAVIOR
from . import PERMISSION
from . import RECORDS
from collective.imageeditor import PACKAGE_NAME
from plone import api
from plone.dexterity.interfaces import IDexterityFTI
from zope.component import getUtility

import pytest


class TestSetupInstall:
    @pytest.fixture(autouse=True)
    def _setup(self, portal) -> None:
        self.portal = portal

    def test_addon_installed(self):
        """The add-on is installed, with no upgrade pending."""
        assert api.addon.get(PACKAGE_NAME).flags == ["installed"]

    def test_browserlayer(self, browser_layers):
        """IBrowserLayer is registered."""
        from collective.imageeditor.interfaces import IBrowserLayer

        assert IBrowserLayer in browser_layers

    def test_latest_version(self, profile_last_version):
        """Latest version of the default profile."""
        assert profile_last_version(f"{PACKAGE_NAME}:default") == "1000"

    @pytest.mark.parametrize("name,default", RECORDS)
    def test_registry_record(self, name: str, default):
        """Registry records exist with their defaults."""
        assert api.portal.get_registry_record(name) == default

    def test_configlet(self, controlpanel_actions):
        """The Image editor configlet is registered."""
        assert "image-editor" in controlpanel_actions

    def test_behavior_on_image(self):
        """The design behavior is added to Image, keeping the others."""
        behaviors = getUtility(IDexterityFTI, name="Image").behaviors
        assert behaviors[-1] == BEHAVIOR
        assert "plone.publication" in behaviors
        assert behaviors.count(BEHAVIOR) == 1

    @pytest.mark.parametrize(
        "role,expected",
        [
            ("Manager", True),
            ("Site Administrator", True),
            ("Editor", True),
            ("Contributor", True),
            ("Reviewer", False),
            ("Reader", False),
            ("Member", False),
            ("Anonymous", False),
        ],
    )
    def test_permission(self, role: str, expected: bool):
        """Background removal is granted to the roles that edit content."""
        roles = [
            item["name"]
            for item in self.portal.rolesOfPermission(PERMISSION)
            if item["selected"]
        ]
        assert (role in roles) is expected
