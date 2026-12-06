"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { UserPrivateKeys } from "../../../../packages/crypto/key-vault/src/index";
import type { Keyring } from "./keyring";
import { FileService, FILE_PAGE_SIZE, keyFingerprint } from "./file-service";
import { fileErrorMessage } from "./file-errors";

type Props = { token: string; userId: string; keys: UserPrivateKeys; keyring: Keyring;
  apiBase: string; supabaseUrl: string; supabaseKey: string; storageOrigin: string };
type FileRow = { fileId: string; ownerId: string; plainSize: number; createdAt: string };

export function FileWorkspace(props: Props) {
  const service = useMemo(() => {
    try { return new FileService({ ...props }); } catch { return null; }
  }, [props.token, props.userId, props.keys, props.keyring, props.apiBase, props.supabaseUrl, props.supabaseKey, props.storageOrigin]);
  const [files, setFiles] = useState<FileRow[]>([]);
  const [page, setPage] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [selected, setSelected] = useState("");
  const [recipient, setRecipient] = useState("");
  const [recipientFingerprint, setRecipientFingerprint] = useState("");
  const [revokeRecipient, setRevokeRecipient] = useState("");
  const [sender, setSender] = useState("");
  const [senderFingerprint, setSenderFingerprint] = useState("");
  const [ownFingerprints, setOwnFingerprints] = useState({ encryption: "", signing: "" });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const operation = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    if (service) void service.listPage(controller.signal).then(result => { setFiles(result.files); setHasNext(result.hasNext); setPage(0); setSelected(""); }).catch(() => { if (!controller.signal.aborted) setMessage("파일 목록을 불러오지 못했습니다."); });
    void Promise.all([keyFingerprint(props.keyring.encryptionPublicKeyJwk), keyFingerprint(props.keyring.signingPublicKeyJwk)])
      .then(([encryption, signing]) => { if (!controller.signal.aborted) setOwnFingerprints({ encryption, signing }); })
      .catch(() => { if (!controller.signal.aborted) setMessage("공개키 지문을 확인하지 못했습니다."); });
    return () => { controller.abort(); const active = operation.current; operation.current = null; active?.abort(); };
  }, [service, props.keyring]);

  async function loadPage(target: number, signal: AbortSignal) {
    if (!service) return;
    const result = await service.listPage(signal, target * FILE_PAGE_SIZE);
    signal.throwIfAborted();
    setFiles(result.files); setHasNext(result.hasNext); setPage(target);
    setSelected(current => result.files.some(item => item.fileId === current) ? current : "");
  }
  async function run(action: (signal: AbortSignal) => Promise<void>, success: string, operationKind?: "download" | "upload", refresh = true) {
    if (!service || operation.current) return;
    const controller = new AbortController(); operation.current = controller; setBusy(true); setMessage("");
    try {
      await action(controller.signal); controller.signal.throwIfAborted();
      setMessage(success);
      if (refresh) {
        try { await loadPage(page, controller.signal); }
        catch { if (!controller.signal.aborted) setMessage(`${success} 파일 목록을 갱신하지 못했습니다.`); }
      }
    } catch (error) {
      if (controller.signal.aborted && operationKind === "upload" && operation.current === controller) {
        setMessage("업로드 중단을 요청했습니다. 완료 처리 중이었다면 저장됐을 수 있으니 다시 올리기 전에 파일 목록을 확인해 주세요.");
      } else if (!controller.signal.aborted) {
        setMessage(fileErrorMessage(error, operationKind));
      }
    } finally { if (operation.current === controller) { operation.current = null; setBusy(false); setUploading(false); } }
  }
  function upload(event: FormEvent) {
    event.preventDefault();
    if (!service || !file || operation.current) return;
    const selectedFile = file;
    setUploading(true);
    void run(signal => service.upload(selectedFile, signal, (done, total) => setProgress(total ? Math.round(done * 100 / total) : 100)), "암호화하여 업로드했습니다.", "upload");
  }
  function share(event: FormEvent) {
    event.preventDefault(); if (!service) return;
    void run(signal => service.share(selected, recipient.trim(), recipientFingerprint.trim(), signal), "지문을 확인하고 파일 공유 권한을 부여했습니다.");
  }
  function download(event: FormEvent) {
    event.preventDefault(); if (!service) return;
    void run(async signal => {
      const { blob, filename } = await service.download(selected, sender.trim(), senderFingerprint.trim(), signal);
      signal.throwIfAborted();
      const url = URL.createObjectURL(blob);
      try { const link = document.createElement("a"); link.href = url; link.download = filename; link.click(); }
      finally { setTimeout(() => URL.revokeObjectURL(url), 60_000); }
    }, "서명과 무결성을 확인하고 다운로드를 시작했습니다.", "download");
  }
  function revoke(event: FormEvent) {
    event.preventDefault(); if (!service) return;
    void run(signal => service.revoke(selected, revokeRecipient.trim(), signal), "공유 권한을 회수했습니다. 이미 발급된 링크는 만료될 때까지 유효할 수 있습니다.");
  }

  if (!service) return <p role="status">파일 서비스를 사용할 수 없습니다. API 및 저장소 설정을 확인해 주세요.</p>;
  return <section>
    <h2>암호화 파일 공유</h2>
    <p>내 사용자 ID: <code>{props.userId}</code></p>
    <p>내 암호화 공개키 지문: <code>{ownFingerprints.encryption}</code></p>
    <p>내 서명 공개키 지문: <code>{ownFingerprints.signing}</code></p>
    <p>공유 전 수신자의 사용자 ID와 암호화 키 지문을, 다운로드 전 발신자의 ID와 서명 키 지문을 별도 연락 수단으로 확인하세요.</p>
    <form onSubmit={upload}>
      <label>파일 (최대 64 MiB) <input type="file" disabled={busy} onChange={e => { setFile(e.target.files?.[0] ?? null); setProgress(0); }} /></label>
      <button disabled={busy || !file}>암호화 업로드</button>
      {uploading && <><progress aria-label="업로드 진행률" max={100} value={progress} /><button type="button" onClick={() => operation.current?.abort()}>업로드 취소</button></>}
    </form>
    <label>파일 선택 <select value={selected} onChange={e => setSelected(e.target.value)} disabled={busy}>
      <option value="">선택하세요</option>
      {files.map(item => <option value={item.fileId} key={item.fileId}>{item.fileId} · {item.plainSize}바이트{item.ownerId === props.userId ? " · 내 파일" : " · 공유받음"}</option>)}
    </select></label>
    <button type="button" disabled={busy} onClick={() => void run(signal => loadPage(page, signal), "파일 목록을 갱신했습니다.", undefined, false)}>목록 새로고침</button>
    <button type="button" disabled={busy || page === 0} onClick={() => void run(signal => loadPage(page - 1, signal), "이전 페이지를 불러왔습니다.", undefined, false)}>이전 페이지</button>
    <span aria-label="현재 페이지">{page + 1}페이지</span>
    <button type="button" disabled={busy || !hasNext} onClick={() => void run(signal => loadPage(page + 1, signal), "다음 페이지를 불러왔습니다.", undefined, false)}>다음 페이지</button>
    <form onSubmit={share}>
      <h3>파일 공유</h3>
      <label>수신자 사용자 ID <input required value={recipient} onChange={e => setRecipient(e.target.value)} /></label>
      <label>수신자 암호화 키 지문 <input required value={recipientFingerprint} onChange={e => setRecipientFingerprint(e.target.value)} /></label>
      <button disabled={busy || !selected}>지문 확인 후 공유</button>
    </form>
    <form onSubmit={download}>
      <h3>검증 후 다운로드</h3>
      <label>발신자 사용자 ID <input required value={sender} onChange={e => setSender(e.target.value)} /></label>
      <label>발신자 서명 키 지문 <input required value={senderFingerprint} onChange={e => setSenderFingerprint(e.target.value)} /></label>
      <button disabled={busy || !selected}>검증 후 다운로드</button>
    </form>
    {files.some(item => item.fileId === selected && item.ownerId === props.userId) && <form onSubmit={revoke}>
      <h3>공유 권한 회수</h3>
      <label>회수할 수신자 사용자 ID <input required value={revokeRecipient} onChange={e => setRevokeRecipient(e.target.value)} /></label>
      <button disabled={busy || !revokeRecipient.trim()}>공유 권한 회수</button>
      <p>이미 발급된 다운로드 링크는 만료될 때까지 유효할 수 있습니다.</p>
    </form>}
    {message && <p role="status">{message}</p>}
  </section>;
}
