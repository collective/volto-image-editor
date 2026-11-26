from .. import image_bytes
from plone import api
from plone.app.testing import SITE_OWNER_NAME
from plone.namedfile.file import NamedBlobImage
from plone.registry.interfaces import IRegistry
from Products.CMFPlone.Portal import PloneSite
from typing import Any
from zope.component import getUtility

import pytest
import transaction


#: Users with a single global role: (username, password, role).
USERS: tuple[tuple[str, str, str], ...] = (
    ("contributor", "secret-contributor-password", "Contributor"),
    ("member", "secret-member-password", "Member"),
)


@pytest.fixture
def portal(functional_portal) -> PloneSite:
    """The functional portal with an Image item, ``image``, committed."""
    with api.env.adopt_roles(["Manager"]):
        api.content.create(
            container=functional_portal,
            type="Image",
            id="image",
            title="Image",
            image=NamedBlobImage(data=image_bytes(), filename="image.png"),
        )
        with api.env.adopt_user(username=SITE_OWNER_NAME):
            for username, password, role in USERS:
                api.user.create(
                    email=f"{username}@example.org",
                    username=username,
                    password=password,
                    roles=[role],
                )
    transaction.commit()
    return functional_portal


@pytest.fixture
def set_records(portal) -> Any:
    """Return a setter of registry records that commits."""

    def func(**values: Any) -> None:
        registry = getUtility(IRegistry)
        for name, value in values.items():
            registry[f"collective.imageeditor.{name}"] = value
        transaction.commit()

    return func


@pytest.fixture
def session(portal, request_factory) -> Any:
    """Return a factory of REST API sessions by user name.

    ``"Manager"`` and ``"Anonymous"`` are pytest-plone's; other names are
    the users of :data:`USERS`.
    """
    passwords = {username: password for username, password, _ in USERS}

    def func(user: str = "Manager", api: bool = True) -> Any:
        if user in passwords:
            return request_factory(basic_auth=(user, passwords[user]), api=api)
        return request_factory(role=user, api=api)

    return func
