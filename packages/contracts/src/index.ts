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

/** Proposed v2 file format; key-vault bundle formatVersion remains 1. */
export interface MetadataEnvelopeV2 {
  iv: Base64;
  ciphertext: Base64;
}

export interface FileManifestV2 {
  formatVersion: 2;
  fileId: string;
  chunkSize: number;
  plainSize: number;
  chunkCount: number;
  chunks: EncryptedChunkManifestEntry[];
  signingKeyId: string;
  metadataSha256: Base64;
}

/** Contract proposal only: endpoint and clients require coordinated v2 work. */
export interface CompleteUploadRequestV2 {
  manifest: FileManifestV2;
  manifestBytes: Base64;
  signature: Base64;
  encryptedFek: Base64;
  recipientKeyVersion: string;
  metadataEnvelope: MetadataEnvelopeV2;
}

export interface FilePermissionEnvelope {
  fileId: string;
  recipientUserId: string;
  encryptedFek: Base64;
  recipientKeyVersion: string;
}
