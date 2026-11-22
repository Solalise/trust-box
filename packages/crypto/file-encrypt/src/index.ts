/**
 * Team A-owned upload crypto module.
 *
 * Required implementation: 8 MiB AES-256-GCM chunks, unique 12-byte IV per
 * FEK, SHA-256 ciphertext manifest, and RSA-PSS signing of canonical manifest.
 */
export const DEFAULT_CHUNK_SIZE_BYTES = 8 * 1024 * 1024;
