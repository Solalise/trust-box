/**
 * Team C-owned download crypto module.
 *
 * Required implementation: RSA-OAEP FEK restoration, RSA-PSS manifest
 * verification, SHA-256 ciphertext verification, and AES-256-GCM decryption.
 * Stop before producing plaintext if any verification fails.
 */
export const RSA_PSS_SALT_LENGTH = 32;
