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

## 송신자 공개키 신뢰 전제 (프로토타입)

수신자는 파일 패키지와 독립적으로 확인한 송신자 ID, 키 버전 및 RSA-PSS 공개키를 검증기에 전달한다. `signingKeyId`는 사용자별 버전이므로 단독으로 송신자를 식별하지 않는다. 검증기는 전달된 키가 서명과 일치하는지만 확인하며, 사용자 ID와 공개키의 최초 연결이나 키 변경의 신뢰성을 스스로 보장하지 않는다. 실제 연동 전 별도 경로의 지문 대조 또는 인증서 기반 확인, 키 변경 검증 및 안전한 신뢰 저장소가 필요하다. 서버 또는 다운로드 응답에서 받은 키를 확인 없이 신뢰하면 안 된다.
