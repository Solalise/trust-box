# 암호 포맷 계약

## 키 용도

- 사용자당 RSA-OAEP 3072비트 키쌍 1개: FEK 래핑·복원 전용
- 사용자당 RSA-PSS 3072비트 키쌍 1개: 매니페스트 서명·검증 전용
- 파일당 AES-256-GCM FEK 1개: 파일 청크 암복호화 전용

## 개인키 번들

가입 직후 브라우저는 각 개인키를 PKCS#8로 내보내 하나의 JSON payload로 묶는다. 이 payload는 PBKDF2-HMAC-SHA-256(초기 600,000회, salt 16바이트)으로 파생한 AES-256-GCM KEK로만 암호화한다.

```json
{
  "formatVersion": 1,
  "kdf": {
    "algorithm": "PBKDF2",
    "hash": "SHA-256",
    "iterations": 600000,
    "salt": "base64"
  },
  "iv": "base64-12-byte-iv",
  "ciphertext": "base64-ciphertext-and-gcm-tag"
}
```

API와 DB는 이 객체를 불투명한 암호문으로 취급하며 개인키·비밀번호·KEK를 복호화하거나 로그에 남기지 않는다.

## 파일 매니페스트 최소 필드

```json
{
  "formatVersion": 1,
  "fileId": "uuid",
  "chunkSize": 8388608,
  "plainSize": 0,
  "chunkCount": 0,
  "chunks": [{ "index": 0, "iv": "base64", "cipherSha256": "base64" }],
  "signingKeyId": "key-version"
}
```

- 각 청크의 IV는 12바이트이며 같은 FEK에서 재사용할 수 없다.
- 매니페스트의 canonical encoding, 서명 입력, Base64 규칙은 첫 구현 PR에서 고정한다.
- AES-GCM 인증 태그 실패, SHA-256 불일치, RSA-PSS 검증 실패 시 즉시 중단한다.

## 백엔드 연동 포맷 제안 (2026-11-30, A/C/PM 리뷰 대기)

`metadataSha256`를 매니페스트에 추가한다. 값은 아래 canonical encoding으로
인코딩한 `metadataEnvelope`의 SHA-256(표준 padded Base64)이다.
`metadataEnvelope`는 `{iv,ciphertext}`만 허용하며 파일 FEK로 AES-GCM 암호화한다.
메타데이터 IV는 모든 청크 IV와 달라야 한다. ciphertext에는 16바이트 태그를 포함한다.
빈 파일은 청크 0개이며 메타데이터는 그대로 서명에 결합한다.

서명할 매니페스트 바이트는 키를 재귀적으로 정렬한 JSON UTF-8로 한다.
공백/개행/BOM 없이, ASCII escape 없이 인코딩한다. 숫자는 이 스키마의 정수만 사용한다.
서버가 `manifestBytes`와 이 결과의 바이트 일치를 검사한다.
RSA-PSS는 이 바이트를 입력으로 SHA-256과 saltLength=32를 적용한다
(별도로 해시한 값을 다시 SHA-256 처리하지 않는다).
모든 바이너리는 URL-safe가 아닌 표준 padded Base64이다.
청크 ciphertext는 Web Crypto AES-GCM 출력 그대로 16바이트 태그가 뒤에 붙는다.
서버는 평문 키를 갖지 않아 GCM 태그나 RSA-OAEP FEK의 실제 유효성을 검증하지 못한다.
수신 브라우저가 서명 → SHA-256 → GCM 태그를 검증하고 그 뒤에만 원문을 노출해야 한다.
이는 아직 구현되지 않은 팀원 업로드/다운로드 모듈의 연동 요구사항이다.
