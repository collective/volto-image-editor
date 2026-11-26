"""``collective.imageeditor.ExportFormats``: formats the editor exports to."""

from collective.imageeditor import _
from typing import Any
from zope.interface import provider
from zope.schema.interfaces import IVocabularyFactory
from zope.schema.vocabulary import SimpleTerm
from zope.schema.vocabulary import SimpleVocabulary


#: ``auto`` keeps the source's format, or PNG when it cannot.
EXPORT_FORMATS: tuple[tuple[str, Any], ...] = (
    ("auto", _("Same as the source")),
    ("image/png", _("PNG")),
    ("image/jpeg", _("JPEG")),
    ("image/webp", _("WebP")),
)


@provider(IVocabularyFactory)
def export_formats(context: Any) -> SimpleVocabulary:
    """Return the export formats.

    :param context: Ignored.
    :returns: Terms whose values and tokens are the format names.
    """
    return SimpleVocabulary([
        SimpleTerm(value=value, token=value, title=title)
        for value, title in EXPORT_FORMATS
    ])
