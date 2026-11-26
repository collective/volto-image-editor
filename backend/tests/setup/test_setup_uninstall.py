from . import BEHAVIOR
from . import RECORDS
from collective.imageeditor import PACKAGE_NAME
from plone import api
from plone.dexterity.interfaces import IDexterityFTI
from zope.component import getUtility

import pytest


class TestSetupUninstall:
    @pytest.fixture(autouse=True)
    def uninstalled(self, installer):
        installer.uninstall_product(PACKAGE_NAME)

    def test_addon_uninstalled(self, installer):
        """collective.imageeditor is uninstalled."""
        assert installer.is_product_installed(PACKAGE_NAME) is False

    def test_browserlayer_not_registered(self, browser_layers):
        """IBrowserLayer is not registered."""
        from collective.imageeditor.interfaces import IBrowserLayer

        assert IBrowserLayer not in browser_layers

    @pytest.mark.parametrize("name,default", RECORDS)
    def test_registry_record_removed(self, name: str, default):
        """Registry records are removed."""
        assert api.portal.get_registry_record(name, default=None) is None

    def test_configlet_removed(self, controlpanel_actions):
        """The configlet is removed."""
        assert "image-editor" not in controlpanel_actions

    def test_behavior_removed(self):
        """The design behavior is removed from Image, keeping the others."""
        behaviors = getUtility(IDexterityFTI, name="Image").behaviors
        assert BEHAVIOR not in behaviors
        assert "plone.publication" in behaviors
