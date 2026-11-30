from fastapi import FastAPI

from app.modules.identity.router import router as identity_router

app = FastAPI(
    title="TrustBox API",
    version="0.1.0",
    description="Authorization and encrypted-file metadata API. Plaintext never enters this service.",
)
app.include_router(identity_router)


@app.get("/health", tags=["system"])
async def health_check() -> dict[str, str]:
    return {"status": "ok"}
