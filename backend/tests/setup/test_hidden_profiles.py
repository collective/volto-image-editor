from collective.imageeditor.setuphandlers import HiddenProfiles


def test_hidden_profiles():
    hidden = HiddenProfiles()
    assert hidden.getNonInstallableProfiles() == ["collective.imageeditor:uninstall"]
    assert hidden.getNonInstallableProducts() == []
