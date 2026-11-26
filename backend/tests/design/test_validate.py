from .. import BASE_DESIGN
from .. import make_design
from collective.imageeditor.design.validate import pointer
from collective.imageeditor.design.validate import schema_error

import copy
import pytest


class TestSchemaError:
    def test_valid(self):
        assert schema_error(BASE_DESIGN) is None

    def test_valid_with_images(self):
        assert (
            schema_error(make_design("asset:" + "a" * 64, ("/a.png", "/b.png"))) is None
        )

    def test_root(self):
        assert schema_error([]) == "/: [] is not of type 'object'"

    def test_missing_property(self):
        value = copy.deepcopy(BASE_DESIGN)
        del value["width"]
        assert schema_error(value) == "/: 'width' is a required property"

    def test_nested(self):
        value = copy.deepcopy(BASE_DESIGN)
        value["width"] = 0
        assert schema_error(value) == "/width: 0 is less than the minimum of 1"

    def test_unknown_layer_property(self):
        value = copy.deepcopy(BASE_DESIGN)
        value["layers"][1]["onclick"] = "alert(1)"
        assert schema_error(value).startswith("/layers/1")


@pytest.mark.parametrize(
    "parts,expected",
    [([], ""), (["layers", 0, "src"], "/layers/0/src"), (["a/b~c"], "/a~1b~0c")],
)
def test_pointer(parts, expected):
    assert pointer(parts) == expected
