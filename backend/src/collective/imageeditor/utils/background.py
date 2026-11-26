"""The optional background removal engine, rembg.

rembg and onnxruntime are large, so they are an optional extra
(``collective.imageeditor[rembg]``). Importing them is slow, so whether they
are available is checked once, and the model session is created once.
"""

from collective.imageeditor import logger
from functools import cache
from typing import Any

import os


#: Environment variable naming the rembg model.
MODEL_VARIABLE: str = "COLLECTIVE_IMAGEEDITOR_REMBG_MODEL"

#: The default model, u2net, is under the Apache 2.0 license. rembg's own
#: default changes between releases and may not allow commercial use.
DEFAULT_MODEL: str = "u2net"


@cache
def engine_available() -> bool:
    """Tell whether rembg can be imported.

    :returns: ``True`` when ``rembg`` imports.
    """
    try:
        import rembg  # noqa: F401
    # Some rembg releases call sys.exit() when onnxruntime is missing.
    except (Exception, SystemExit):
        logger.info("rembg is not available: background removal is disabled.")
        return False
    return True


@cache
def session() -> Any:
    """Return the rembg session, created on first use.

    The model is ``$COLLECTIVE_IMAGEEDITOR_REMBG_MODEL``, or ``u2net``.

    :returns: A rembg session.
    """
    from rembg import new_session

    return new_session(os.environ.get(MODEL_VARIABLE) or DEFAULT_MODEL)


def remove_background(data: bytes) -> bytes:
    """Remove the background of an image.

    :param data: The image file contents.
    :returns: A PNG with a transparent background.
    """
    from rembg import remove

    result: bytes = remove(data, session=session())
    return result
