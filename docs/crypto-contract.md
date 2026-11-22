# 암호 포맷 계약

## 키 용도

- 사용자당 RSA-OAEP 3072비트 키쌍 1개: FEK 래핑·복원 전용
- 사용자당 RSA-PSS 3072비트 키쌍 1개: 매니페스트 서명·검증 전용
- 파일당 AES-256-GCM FEK 1개: 파일 청크 암복호화 전용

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
