# API 계약 초안

모든 보호 API는 Supabase JWT를 검증하고, URL 발급 직전에 소유자 또는 `file_permissions` 권한을 확인한다.

| 메서드·경로 | 용도 | 권한 |
| --- | --- | --- |
| `POST /v1/keyring` | 공개키·암호화 개인키 번들 등록 또는 교체 | 본인 |
| `GET /v1/keyring/me` | 잠긴 개인키 번들 조회 | 본인 |
| `POST /v1/uploads` | 업로드 세션·PUT URL 생성 | 로그인 사용자 |
| `POST /v1/uploads/{id}/complete` | 매니페스트·서명·소유자 FEK 저장 | 소유자 |
| `GET /v1/files` | 소유·공유 파일 목록 | 권한 사용자 |
| `GET /v1/files/{id}/download` | 매니페스트·수신자 FEK·GET URL 발급 | 권한 사용자 |
| `POST /v1/files/{id}/permissions` | 수신자별 `encrypted_fek` 저장 | 소유자 |
| `DELETE /v1/files/{id}/permissions/{user_id}` | 향후 다운로드 권한 회수 | 소유자 |

구체적인 JSON 스키마 변경은 구현 PR보다 먼저 이 문서와 `packages/contracts/`에 반영한다.

## 키링 등록 요청 최소 필드

```json
{
  "encryptionPublicKeyJwk": {},
  "signingPublicKeyJwk": {},
  "encryptedPrivateKeyBundle": {
    "formatVersion": 1,
    "kdf": { "algorithm": "PBKDF2", "hash": "SHA-256", "iterations": 600000, "salt": "base64" },
    "iv": "base64",
    "ciphertext": "base64"
  },
  "keyVersion": "v1"
}
```

인증된 사용자의 ID는 JWT에서 얻으며 요청 본문으로 받지 않는다.
