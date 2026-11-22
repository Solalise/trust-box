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
