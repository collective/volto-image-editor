from plone import api

import transaction


class TestControlPanel:
    def test_listed(self, session):
        response = session().get("@controlpanels")
        assert response.status_code == 200
        panels = {panel["@id"].rsplit("/", 1)[-1]: panel for panel in response.json()}
        assert panels["image-editor"]["title"] == "Image editor"
        assert panels["image-editor"]["group"] == "Add-on Configuration"

    def test_get(self, session):
        response = session().get("@controlpanels/image-editor")
        assert response.status_code == 200
        data = response.json()
        assert data["title"] == "Image editor"
        assert data["schema"]["fieldsets"][0]["fields"] == [
            "background_removal",
            "max_canvas_size",
            "export_format",
            "export_quality",
            "canvas_presets",
            "fonts",
            "max_asset_size",
        ]
        assert data["data"]["export_format"] == {
            "title": "Same as the source",
            "token": "auto",
        }
        assert data["data"]["max_asset_size"] == 15
        assert data["data"]["background_removal"] is True

    def test_patch(self, session, portal):
        response = session().patch(
            "@controlpanels/image-editor",
            json={"background_removal": False, "export_format": "image/jpeg"},
        )
        assert response.status_code == 204
        transaction.begin()
        assert not api.portal.get_registry_record(
            "collective.imageeditor.background_removal"
        )
        assert (
            api.portal.get_registry_record("collective.imageeditor.export_format")
            == "image/jpeg"
        )

    def test_patch_invalid(self, session):
        response = session().patch(
            "@controlpanels/image-editor", json={"export_quality": 101}
        )
        assert response.status_code == 400

    def test_anonymous(self, session):
        assert (
            session("Anonymous").get("@controlpanels/image-editor").status_code == 401
        )

    def test_classic_view(self, session):
        response = session(api=False).get("@@image-editor-controlpanel")
        assert response.status_code == 200
        assert "Settings of the image editor." in response.text
        assert "form.widgets.max_canvas_size" in response.text
