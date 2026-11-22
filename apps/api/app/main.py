from fastapi import FastAPI

app = FastAPI(
    title="TrustBox API",
    version="0.1.0",
    description="Authorization and encrypted-file metadata API. Plaintext never enters this service.",
)


@app.get("/health", tags=["system"])
async def health_check() -> dict[str, str]:
    return {"status": "ok"}
