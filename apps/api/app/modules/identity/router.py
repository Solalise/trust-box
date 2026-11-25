from fastapi import APIRouter, HTTPException, status

from .schemas import KeyringResponse, KeyringUpsertRequest

router = APIRouter(prefix="/v1/keyring", tags=["identity"])


@router.post("", response_model=KeyringResponse, status_code=status.HTTP_201_CREATED)
async def create_or_replace_keyring(payload: KeyringUpsertRequest) -> KeyringResponse:
    """Contract endpoint. JWT dependency and Supabase repository are added before integration."""
    del payload
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Keyring persistence requires Supabase JWT and repository integration.",
    )


@router.get("/me", response_model=KeyringResponse)
async def read_my_keyring() -> KeyringResponse:
    """The authenticated caller may read only their own encrypted key bundle."""
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Keyring persistence requires Supabase JWT and repository integration.",
    )
