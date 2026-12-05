import { AuthPanel } from "../features/auth/AuthPanel";

const features = [
  "AES-256-GCM 청크 암호화",
  "RSA-OAEP 사용자별 FEK 전달",
  "RSA-PSS 서명과 SHA-256 검증"
];

export default function HomePage() {
  return (
    <main>
      <p className="eyebrow">E2EE FILE STORAGE</p>
      <h1>TrustBox</h1>
      <p className="lead">파일 원문은 브라우저 밖으로 나가지 않습니다.</p>
      <ul>
        {features.map((feature) => <li key={feature}>{feature}</li>)}
      </ul>
      <AuthPanel />
      <p className="notice">업로드, 공유, 다운로드 기능은 연동 중입니다.</p>
    </main>
  );
}
