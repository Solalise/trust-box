/**
 * PM-owned key lifecycle module.
 *
 * Required implementation: separate RSA-OAEP and RSA-PSS 3072-bit keypairs;
 * PBKDF2-HMAC-SHA-256 KEK derivation; AES-256-GCM encrypted private-key bundle.
 * Never persist plaintext private keys or passwords.
 */
export const KEY_VAULT_CONTRACT_VERSION = 1;
