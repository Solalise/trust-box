/**
 * Shared contracts only. Runtime API clients and crypto implementations live
 * in feature-owned packages. Change this file through a contract PR.
 */

export type Base64 = string;

export interface PublicKeyBundle {
  encryptionPublicKeyJwk: JsonWebKey;
  signingPublicKeyJwk: JsonWebKey;
  keyVersion: string;
}

export interface KeyDerivationParameters {
  algorithm: "PBKDF2";
  hash: "SHA-256";
  iterations: number;
  salt: Base64;
}

/** Opaque to the API: the private keys are encrypted in the browser. */
export interface EncryptedPrivateKeyBundle {
  formatVersion: 1;
  kdf: KeyDerivationParameters;
  iv: Base64;
  ciphertext: Base64;
}

export interface EncryptedChunkManifestEntry {
  index: number;
  iv: Base64;
  cipherSha256: Base64;
}

export interface FileManifest {
  formatVersion: 1;
  fileId: string;
  chunkSize: number;
  plainSize: number;
  chunkCount: number;
  chunks: EncryptedChunkManifestEntry[];
  signingKeyId: string;
}

export interface FilePermissionEnvelope {
  fileId: string;
  recipientUserId: string;
  encryptedFek: Base64;
  recipientKeyVersion: string;
}
