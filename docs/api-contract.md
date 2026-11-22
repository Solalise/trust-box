# API 계약 초안

모든 보호 API는 Supabase JWT를 검증하고, URL 발급 직전에 소유자 또는 `file_permissions` 권한을 확인한다.

| 메서드·경로 | 용도 | 권한 |
| --- | --- | --- |
| `POST /v1/keyring` | 공개키·암호화 개인키 번들 등록 | 본인 |
| `GET /v1/keyring/me` | 잠긴 개인키 번들 조회 | 본인 |
| `POST /v1/uploads` | 업로드 세션·PUT URL 생성 | 로그인 사용자 |
| `POST /v1/uploads/{id}/complete` | 매니페스트·서명·소유자 FEK 저장 | 소유자 |
| `GET /v1/files` | 소유·공유 파일 목록 | 권한 사용자 |
| `GET /v1/files/{id}/download` | 매니페스트·수신자 FEK·GET URL 발급 | 권한 사용자 |
| `POST /v1/files/{id}/permissions` | 수신자별 `encrypted_fek` 저장 | 소유자 |
| `DELETE /v1/files/{id}/permissions/{user_id}` | 향후 다운로드 권한 회수 | 소유자 |

구체적인 JSON 스키마 변경은 구현 PR보다 먼저 이 문서와 `packages/contracts/`에 반영한다.
