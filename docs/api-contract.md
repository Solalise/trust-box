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

## 백엔드 연동 구현안 (2026-11-30, 팀 리뷰 및 실제 DB 검증 대기)

기존 8개 경로를 유지한다. 다음 JSON 필드 상세화는 업로드/다운로드 담당자와
리뷰할 연동안이며, 브라우저의 업로드·복호화 모듈은 아직 골격 상태다.

- `POST /v1/uploads`: `{plainSize, chunkSize:8388608, chunkCount}`.
  응답 `{fileId,uploadId,expiresAt,expiresIn,chunks:[{index,url,headers}]}`.
  URL 만료 기본 120초, 최대 300초. 세션은 1시간이다. 생성 재요청은 별도 세션이다.
- `POST /v1/uploads/{uploadId}/complete`: `{manifest,manifestBytes,signature,
  encryptedFek,recipientKeyVersion,metadataEnvelope}`. 바이너리는 표준 padded Base64.
  응답 `{fileId,status:"ready"}`. 동일 완료 요청은 재시도 가능, 다른 내용은 409.
  서버가 서명 검증 및 R2 복사본의 크기·SHA-256을 확인한 후 전용 RPC로 원자 완료한다.
- `GET /v1/files?limit=50&offset=0`: `{files:[{fileId,ownerId,status,plainSize,createdAt}]}`.
  RLS로 접근 가능한 ready 파일만 반환한다.
- `GET /v1/files/{fileId}/download`: `{fileId,manifest,manifestBytes,signature,
  metadataEnvelope,encryptedFek,recipientKeyVersion,signerUserId,signerKeyVersion,
  signingPublicKeyJwk,expiresIn,chunks:[{index,url}]}`.
- `POST /v1/files/{fileId}/permissions`: `{recipientUserId,encryptedFek,recipientKeyVersion}`.
  응답 201 `{permissionId}`. 이미 활성인 공유는 409, 회수된 공유는 재부여 가능.
- `DELETE /v1/files/{fileId}/permissions/{userId}`: 204, 반복 회수도 204.
- 키링 등록은 동일 공개키/버전의 암호화 번들 갱신을 허용한다. 키 교체는 이력 모델이
  준비되기 전까지 409로 거절한다. 등록된 공개키는 별도 RSA-3072 OAEP/PSS 키쌍이다.

오류는 `{error:{code,message,requestId}}`이며 민감한 요청값을 포함하지 않는다.
RLS에 가려진 파일과 존재하지 않는 파일은 404다. 권한 회수는 이후 URL 발급을 막지만
이미 발급된 URL은 만료까지 사용할 수 있고 다운로드한 암호문·FEK·평문은 회수할 수 없다.

공유 클라이언트는 Supabase `get_recipient_public_key(p_user_id)` RPC에서 수신자의 공개키와
버전을 조회해 브라우저에서 FEK를 래핑한다. 개인키 번들은 타인에게 공개하지 않는다.

일반 DB 작업은 사용자 JWT/RLS를 사용한다. **완료 커밋 및 별도 정리 명령의 고정 RPC만** 서버의
`SUPABASE_SERVICE_ROLE_KEY`로 호출한다. 이 키는 브라우저에 제공하지 않는다.
마이그레이션 202611300001은 PM/B 리뷰 후 테스트 DB에 먼저 적용해야 한다.
R2는 비공개 버킷을 유지하고 브라우저 origin에 대한 PUT/GET CORS가 필요하다.
API의 `CORS_ORIGINS`는 허용할 프론트엔드 origin의 JSON 배열로 설정한다.
복사 후 실패하거나 경쟁 완료에서 패한 객체 및 만료 세션의 staging 객체는 별도 정리 명령으로 제거한다.
정상 파일의 DB 참조 객체는 유지하며, 세션은 최소 5분의 PUT URL 만료 여유를 둔다.
정리 명령은 HTTP API로 노출하지 않는다. DB 장애/완료 응답 유실만으로 객체를 즉시 삭제하지 않는다.

실행: `python -m pip install -e "./apps/api[test]"`,
`python -m uvicorn app.main:app --app-dir apps/api`.
검증: `python -m pytest tests/backend -q`.

## DB 배포 영향 및 잔여 객체 정리

`202611300001_add_share_upload_api.sql`은 기존 RLS 마이그레이션 및 PM의
`user_keyrings` 이후에 적용한다. 추가 컬럼은 `files.signing_public_key_jwk`,
`upload_sessions.completion_fingerprint`이다. 업로드 생성·서버 완료·수신자 공개키 RPC와
키 교체/FEK 버전 검사 트리거를 추가한다. 기존 데이터 삭제나 초기화는 없다.
적용 후 키링 공개키 교체는 거절되므로 PM의 키 이력 설계와 함께 리뷰해야 한다.
기존 ready 파일의 공개키 스냅샷은 자동 역산하지 않는다. 배포 전 관리자는 다음을 읽기 전용으로 확인한다:
`select count(*) from public.files where status='ready' and signing_public_key_jwk is null;`

`202611300002_add_share_upload_cleanup.sql`은 정리 대상 조회·세션 잠금 RPC 두 개를 추가한다.
일반 사용자/anon은 실행할 수 없다. SQL 적용 자체는 행/객체를 삭제하거나 세션 상태를 바꾸지 않는다.
실제 공유 DB 적용은 PM/B 리뷰 및 테스트 프로젝트 확인 후 별도로 수행한다.

정리 명령은 `apps/api`에서 `python -m app.cleanup --limit 100`으로 dry-run한다.
`--limit`은 페이지 크기이며 모든 페이지를 순회한다. 명시적인 `--apply` 실행 시에만
만료 세션을 잠금 후 expired로 전환하고 미참조 객체를 삭제한다. 이후 완료 트랜잭션은 거절된다.
completed 세션은 완료 후 5분이 지난 뒤 staging 및 경쟁 시도 잔여 객체만 정리한다.
정상 `file_chunks.object_key`는 보존한다. 실패 후 재실행 가능하며 DB 레코드는 삭제하지 않는다.
스케줄러 등록 및 실제 버킷 삭제 실행은 자동 수행하지 않는다.

로컬 실제 PostgreSQL 엔진 검증: `npm ci --prefix tests/db`, `node tests/db/postgres.test.mjs`.
이 테스트는 메모리 DB에 auth 함수/역할을 구성하고 마이그레이션과 RLS를 실제 실행한다.
호스팅 Supabase Auth/PostgREST 및 여러 DB 연결의 잠금 스트레스 테스트는 대체하지 않는다.
전체 pytest는 설치되어 있는 경우 이 DB 테스트와 PM 키링 모듈의 Web Crypto 호환성 검사도 실행한다.
Node/TypeScript/PGlite가 없으면 해당 검사는 skip으로 표시되며 외부 환경 완료로 간주하지 않는다.
