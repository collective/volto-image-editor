from collective.imageeditor.interfaces import DEFAULT_FONTS


DEFAULT_PRESETS = [
    {"label": "Square", "width": 1080, "height": 1080},
    {"label": "Landscape 16:9", "width": 1920, "height": 1080},
    {"label": "Portrait 4:5", "width": 1080, "height": 1350},
    {"label": "Story 9:16", "width": 1080, "height": 1920},
    {"label": "Banner", "width": 1500, "height": 500},
    {"label": "Open Graph", "width": 1200, "height": 630},
]


class TestImageEditorSettings:
    def test_defaults(self, session, no_rembg):
        response = session("Anonymous").get("@image-editor-settings")
        assert response.status_code == 200
        assert response.json() == {
            "background_removal": False,
            "max_canvas_size": 4096,
            "export_format": "auto",
            "export_quality": 92,
            "canvas_presets": DEFAULT_PRESETS,
            "fonts": DEFAULT_FONTS,
            "max_asset_size": 15 * 1024 * 1024,
        }

    def test_defaults_with_engine(self, session, fake_rembg):
        """Background removal is on by default when rembg is installed."""
        response = session("Anonymous").get("@image-editor-settings")
        assert response.json()["background_removal"] is True

    def test_on_content(self, session, no_rembg):
        response = session("Anonymous").get("image/@image-editor-settings")
        assert response.status_code == 200
        assert response.json()["max_canvas_size"] == 4096

    def test_background_removal(self, session, set_records, fake_rembg):
        set_records(background_removal=True)
        response = session().get("@image-editor-settings")
        assert response.json()["background_removal"] is True

    def test_background_removal_without_engine(self, session, set_records, no_rembg):
        set_records(background_removal=True)
        response = session().get("@image-editor-settings")
        assert response.json()["background_removal"] is False

    def test_background_removal_disabled(self, session, set_records, fake_rembg):
        set_records(background_removal=False)
        response = session().get("@image-editor-settings")
        assert response.json()["background_removal"] is False

    def test_settings(self, session, set_records, no_rembg):
        set_records(
            max_canvas_size=2000,
            export_format="image/webp",
            export_quality=80,
            max_asset_size=2,
            canvas_presets=[
                "Small|100|200",
                "  Spaced  | 300 | 400 ",
                "Too big|2001|100",
                "Zero|0|100",
                "No height|100",
                "Extra|1|2|3",
                "|100|100",
                "Negative|-1|100",
                "Float|1.5|100",
                "Words|a|b",
                "",
            ],
            fonts=["Inter, sans-serif", "  ", " Lobster "],
        )
        data = session().get("@image-editor-settings").json()
        assert data["max_canvas_size"] == 2000
        assert data["export_format"] == "image/webp"
        assert data["export_quality"] == 80
        assert data["max_asset_size"] == 2 * 1024 * 1024
        assert data["canvas_presets"] == [
            {"label": "Small", "width": 100, "height": 200},
            {"label": "Spaced", "width": 300, "height": 400},
        ]
        assert data["fonts"] == ["Inter, sans-serif", "Lobster"]

    def test_empty_lists(self, session, set_records, no_rembg):
        set_records(canvas_presets=None, fonts=[])
        data = session().get("@image-editor-settings").json()
        assert data["canvas_presets"] == DEFAULT_PRESETS
        assert data["fonts"] == []
