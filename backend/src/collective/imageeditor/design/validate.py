"""Validate a design against ``schema.json``."""

from functools import cache
from jsonschema import Draft202012Validator
from jsonschema.exceptions import best_match
from pathlib import Path
from typing import Any

import json


SCHEMA_PATH: Path = Path(__file__).parent / "schema.json"


@cache
def schema_text() -> str:
    """Return ``schema.json`` as text.

    :returns: The schema source.
    """
    return SCHEMA_PATH.read_text(encoding="utf-8")


@cache
def validator() -> Draft202012Validator:
    """Return a validator for ``schema.json``.

    :returns: A cached validator.
    """
    return Draft202012Validator(json.loads(schema_text()))


def pointer(parts: Any) -> str:
    """Build a JSON pointer.

    :param parts: Path segments.
    :returns: The pointer, ``""`` for the document root.
    """
    return "".join(
        "/" + str(part).replace("~", "~0").replace("/", "~1") for part in parts
    )


def schema_error(design: Any) -> str | None:
    """Return the most relevant schema error of a design.

    :param design: The decoded JSON value.
    :returns: ``"<pointer>: <message>"``, or ``None`` when the design is valid.
    """
    error = best_match(validator().iter_errors(design))
    if error is None:
        return None
    return f"{pointer(error.absolute_path) or '/'}: {error.message}"
