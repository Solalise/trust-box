# 호스팅 개발 DB 마이그레이션 이력 점검

2026-12-06 기준 관찰 기록이다. 이 문서는 이력 복구를 실행하거나 DB 스키마를 변경하지 않는다. PM 결정으로 현재 Supabase 프로젝트를 테스트 단계에서 사용한 후 운영 전환할 수 있다. 테스트용 데이터와 이후 실제 사용자 데이터를 구분하며, 운영 전환 절차는 `docs/hosted-test-transition.md`를 따른다.

## 확인된 버전 차이

호스팅 DB에는 아래 마이그레이션이 이름별로 각각 한 번 기록되어 있다. 호스팅 기록에 저장된 SQL과 각 개발 브랜치 파일을 비교했을 때 실행 SQL은 같았다. `create_share_storage_schema`와 `add_share_permission_rls`는 로컬 파일 끝에 설명 주석만 추가로 있다. 줄바꿈과 앞뒤 공백 차이는 무시했다. 비교한 개발 브랜치의 변경은 아직 모두 `develop`에 통합된 상태가 아니다.

| 마이그레이션 이름 | 호스팅 이력 버전 | 로컬 파일 버전 | 로컬 출처 |
| --- | --- | --- | --- |
| `create_user_keyrings` | `20261205085813` | `202611220001` | `develop` |
| `create_share_storage_schema` | `20261205085832` | `202611250001` | 백엔드 통합 초안 |
| `add_share_permission_rls` | `20261205085844` | `202611250002` | 백엔드 통합 초안 |
| `add_share_upload_api` | `20261205085904` | `202611300001` | 백엔드 통합 초안 |
| `add_share_upload_cleanup` | `20261205085916` | `202611300002` | 백엔드 통합 초안 |
| `require_one_chunk_for_empty_files` | `20261205170655` | `20261205121926` | 백엔드 v2 초안 #15 |
| `tighten_user_keyring_privileges` | `20261205170701` | `20261205115742` | 키링 권한 초안 #13 |

빈 파일 마이그레이션과 키링 권한 마이그레이션은 적용 후 함수 정의와 테이블 권한을 조회했다. 이 관찰만으로 실제 로그인 사용자에 대한 전체 RLS 동작이나 파일 전송이 검증된 것은 아니다.

## 정리 전 주의사항과 후속 절차

1. 이력과 코드가 서로 다른 동안에는 호스팅 DB에 `supabase db push`, reset 또는 이력 repair를 임의로 실행하지 않는다. 이름이 같아도 버전이 다르면 마이그레이션 도구가 다른 이력으로 취급할 수 있다.
2. #13·#15를 포함한 통합 PR 머지 이후 최종 `develop`의 마이그레이션 목록과 호스팅 이력을 다시 대조한다. 위 표는 당시 초안의 스냅샷이다.
3. B와 PM이 SQL 내용·적용 순서·의존 관계를 다시 검증하고, 백업 및 복구 방법을 확인한 뒤 공식 CLI의 migration repair 또는 별도로 검토된 이력 정합화 방안을 선택한다. `repair`는 스키마의 실제 상태를 검증하거나 SQL을 실행하는 기능이 아니다.
4. 정합화 전후 이력, 스키마·권한, 테스트 결과를 기록하고 후속 migration의 dry-run을 확인한다. 명령의 정확한 옵션은 설치한 CLI 버전의 `--help`로 확인한다.

참고: [Supabase 데이터베이스 마이그레이션](https://supabase.com/docs/guides/deployment/database-migrations), [CLI migration repair](https://supabase.com/docs/reference/cli/supabase-migration-repair).
