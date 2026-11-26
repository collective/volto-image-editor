from zope.component import getUtility
from zope.schema.interfaces import IVocabularyFactory


def test_export_formats(portal):
    factory = getUtility(IVocabularyFactory, "collective.imageeditor.ExportFormats")
    vocabulary = factory(portal)
    assert [(term.value, term.token) for term in vocabulary] == [
        ("auto", "auto"),
        ("image/png", "image/png"),
        ("image/jpeg", "image/jpeg"),
        ("image/webp", "image/webp"),
    ]
    assert vocabulary.getTerm("auto").title == "Same as the source"
