from collections.abc import AsyncIterator
from typing import Annotated
import re

import httpx
from fastapi import Depends

from app.core.auth import CurrentUser, get_current_user
from app.core.config import Settings, get_settings
from app.core.errors import ApiError, ErrorCode


class UserDataApi:
    """One client per authenticated request. No service-role capability."""
    def __init__(self, settings: Settings, user: CurrentUser, transport: httpx.AsyncBaseTransport | None = None):
        settings.require_database()
        self._client = httpx.AsyncClient(
            base_url=settings.supabase_url.rstrip("/") + "/rest/v1/",
            headers={"apikey": settings.supabase_anon_key.get_secret_value(),
                     "Authorization": "Bearer " + user.access_token.get_secret_value()},
            timeout=settings.http_timeout_seconds, transport=transport,
            follow_redirects=False, trust_env=False,
        )

    async def __aenter__(self):
        await self._client.__aenter__()
        return self

    async def __aexit__(self, *args):
        await self._client.__aexit__(*args)

    async def request(self, method: str, resource: str, *, params=None, json=None):
        # Resource is selected by repository code, never a caller-provided URL.
        if not re.fullmatch(r"(?:rpc/)?[a-z][a-z0-9_]*", resource):
            raise ValueError("Invalid Data API resource")
        try:
            response = await self._client.request(method, resource, params=params, json=json)
            response.raise_for_status()
            return None if response.status_code == 204 else response.json()
        except httpx.HTTPStatusError as exc:
            code = {401: ErrorCode.UNAUTHENTICATED, 403: ErrorCode.FORBIDDEN,
                    404: ErrorCode.NOT_FOUND, 409: ErrorCode.CONFLICT}.get(exc.response.status_code, ErrorCode.UPSTREAM_UNAVAILABLE)
            raise ApiError(code) from None
        except (httpx.HTTPError, ValueError):
            raise ApiError(ErrorCode.UPSTREAM_UNAVAILABLE) from None


async def get_user_data_api(
    user: Annotated[CurrentUser, Depends(get_current_user)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> AsyncIterator[UserDataApi]:
    async with UserDataApi(settings, user) as client:
        yield client
