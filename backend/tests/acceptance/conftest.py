from collective.imageeditor.testing import ACCEPTANCE_INTEGRATION_TESTING
from pytest_plone import fixtures_factory


# Set up only for these tests, and torn down after them: the layer loads
# plone.volto, which the other tests must not see.
globals().update(
    fixtures_factory(
        ((ACCEPTANCE_INTEGRATION_TESTING, "acceptance"),), keep_session=False
    )
)
