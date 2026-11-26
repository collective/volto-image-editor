"""The Image editor control panel, for Volto and for the Classic UI."""

from collective.imageeditor import _
from collective.imageeditor.interfaces import IBrowserLayer
from collective.imageeditor.interfaces import IImageEditorSettings
from collective.imageeditor.interfaces import SETTINGS_PREFIX
from plone.app.registry.browser.controlpanel import ControlPanelFormWrapper
from plone.app.registry.browser.controlpanel import RegistryEditForm
from plone.restapi.controlpanels import RegistryConfigletPanel
from zope.component import adapter
from zope.interface import Interface


#: Id of the configlet in ``portal_controlpanel``.
CONFIGLET_ID: str = "image-editor"


@adapter(Interface, IBrowserLayer)
class ImageEditorControlPanel(RegistryConfigletPanel):
    """``@controlpanels/image-editor``."""

    schema = IImageEditorSettings
    schema_prefix = SETTINGS_PREFIX
    configlet_id = CONFIGLET_ID
    configlet_category_id = "Products"


class ImageEditorControlPanelForm(RegistryEditForm):
    """Edit the settings in the Classic UI."""

    schema = IImageEditorSettings
    schema_prefix = SETTINGS_PREFIX
    label = _("Image editor")
    description = _("Settings of the image editor.")


class ImageEditorControlPanelView(ControlPanelFormWrapper):
    """``@@image-editor-controlpanel``."""

    form = ImageEditorControlPanelForm
