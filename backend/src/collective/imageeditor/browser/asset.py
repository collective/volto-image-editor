"""``@@image-design-asset/<sha256>``: a picture stored with a design."""

from AccessControl.PermissionRole import rolesForPermissionOn
from collective.imageeditor.design.assets import asset_storage
from plone.namedfile.utils import stream_data
from Products.Five.browser import BrowserView
from typing import Any
from zExceptions import NotFound
from zope.interface import implementer
from zope.publisher.interfaces import IPublishTraverse


#: One year: an asset never changes, its address is its hash.
MAX_AGE: int = 365 * 24 * 60 * 60


@implementer(IPublishTraverse)
class DesignAssetView(BrowserView):
    """Stream a stored asset of the context."""

    sha: str | None = None

    def publishTraverse(self, request: Any, name: str) -> "DesignAssetView":
        """Consume the hash path segment.

        :param request: Current request.
        :param name: Path segment after the view name.
        :returns: This view.
        :raises NotFound: For a second segment.
        """
        if self.sha is not None:
            raise NotFound(name)
        self.sha = name
        return self

    def cache_scope(self) -> str:
        """Tell shared caches whether they may keep the asset.

        :returns: ``public`` when anonymous users may view the context,
            else ``private``.
        """
        roles = rolesForPermissionOn("View", self.context)
        return "public" if "Anonymous" in roles else "private"

    def __call__(self) -> Any:
        """Return the asset.

        :returns: The file contents, streamed when committed.
        :raises NotFound: When the context has no asset with this hash.
        """
        storage = asset_storage(self.context)
        asset = storage.get(self.sha) if storage is not None and self.sha else None
        if asset is None:
            raise NotFound(self.sha or "")
        response = self.request.response
        response.setHeader("Content-Type", asset.contentType)
        response.setHeader("Content-Length", str(asset.getSize()))
        response.setHeader(
            "Content-Disposition", f'inline; filename="{asset.filename}"'
        )
        response.setHeader("X-Content-Type-Options", "nosniff")
        response.setHeader("Content-Security-Policy", "default-src 'none'")
        response.setHeader(
            "Cache-Control", f"{self.cache_scope()}, max-age={MAX_AGE}, immutable"
        )
        response.setHeader("ETag", f'"{self.sha}"')
        return stream_data(asset)
