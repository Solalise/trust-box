import {
  decryptPrivateKeyBundle,
  encryptPrivateKeyBundle,
  exportPublicKeyBundle,
  generateUserKeyPairs,
  type EncryptedPrivateKeyBundle,
  type PublicKeyBundle,
  type UserPrivateKeys,
} from "../../../../packages/crypto/key-vault/src/index";

export type Keyring = PublicKeyBundle & {
  userId: string;
  encryptedPrivateKeyBundle: EncryptedPrivateKeyBundle;
};

/** Prepare the first keyring locally. The caller must use an atomic create-only API;
 * the current keyring upsert endpoint is not safe for first-registration races. */
export async function prepareInitialKeyring(passphrase: string): Promise<PublicKeyBundle & {
  encryptedPrivateKeyBundle: EncryptedPrivateKeyBundle;
}> {
  if (!passphrase) throw new KeyringError("UNLOCK_FAILED");
  const keys = await generateUserKeyPairs();
  const encryptedPrivateKeyBundle = await encryptPrivateKeyBundle(passphrase, keys);
  const publicBundle = await exportPublicKeyBundle(keys);
  return { ...publicBundle, encryptedPrivateKeyBundle };
}

export class KeyringError extends Error {
  readonly code: "NOT_FOUND" | "UNAVAILABLE" | "WRONG_USER" | "UNLOCK_FAILED";
  constructor(code: "NOT_FOUND" | "UNAVAILABLE" | "WRONG_USER" | "UNLOCK_FAILED") {
    super(code);
    this.code = code;
  }
}

/** Fetch only the authenticated user's existing keyring. Never generate or overwrite a key on error. */
export async function loadKeyring(apiBase: string, accessToken: string, expectedUserId: string, fetcher: typeof fetch = fetch): Promise<Keyring> {
  const base = new URL(apiBase);
  if (base.protocol !== "https:" && !(base.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname))) {
    throw new KeyringError("UNAVAILABLE");
  }
  let response: Response;
  try {
    response = await fetcher(new URL("/v1/keyring/me", base), {
      headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store", credentials: "omit", redirect: "error",
    });
  } catch { throw new KeyringError("UNAVAILABLE"); }
  if (response.status === 404) throw new KeyringError("NOT_FOUND");
  if (!response.ok) throw new KeyringError("UNAVAILABLE");
  let result: Keyring;
  try { result = await response.json() as Keyring; } catch { throw new KeyringError("UNAVAILABLE"); }
  if (result?.userId !== expectedUserId) throw new KeyringError("WRONG_USER");
  if (!result.keyVersion || !result.encryptionPublicKeyJwk || !result.signingPublicKeyJwk || !result.encryptedPrivateKeyBundle) {
    throw new KeyringError("UNAVAILABLE");
  }
  return result;
}

export async function unlockKeyring(keyring: Keyring, passphrase: string): Promise<UserPrivateKeys> {
  try { return await decryptPrivateKeyBundle(passphrase, keyring.encryptedPrivateKeyBundle); }
  catch { throw new KeyringError("UNLOCK_FAILED"); }
}
