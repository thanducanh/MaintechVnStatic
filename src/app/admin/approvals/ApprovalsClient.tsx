"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  PenTool,
  CheckCircle2,
  XCircle,
  FileSignature,
  Wallet,
  Eye,
  X,
  Eraser,
  Save,
  Loader2,
  ExternalLink,
  UploadCloud,
  ShieldCheck,
  Clock,
} from "lucide-react";

export interface ApprovalDocumentDTO {
  id: number;
  code: string | null;
  title: string;
  category: string;
  status: string;
  partyName: string | null;
  signedDate: string | null;
  expiresAt: string | null;
  feeVnd: number;
  contentHtml: string | null;
  notes: string | null;
  createdBy: string | null;
  approvalStatus: string;
  approvedBy: string | null;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApprovalFinanceDTO {
  id: number;
  code: string | null;
  type: string;
  category: string;
  title: string;
  amountVnd: number;
  status: string;
  recordDate: string;
  dueDate: string | null;
  notes: string | null;
  createdBy: string | null;
  approvalStatus: string;
  approvedBy: string | null;
  approvedAt: string | null;
  createdAt: string;
}

export interface SavedSignatureDTO {
  signatureDataUrl: string;
  signerName: string;
  signerTitle: string;
}

interface ESignMeta {
  signerName: string;
  signerTitle: string;
  signedBy: string;
  signedAt: string;
  signatureDataUrl: string;
}

function extractESign(notes: string | null): ESignMeta | null {
  if (!notes) return null;
  const m = notes.match(/\[E_SIGN:(\{[\s\S]*?\})\]/);
  if (!m) return null;
  try {
    return JSON.parse(m[1]);
  } catch {
    return null;
  }
}

function formatVnd(amount: number) {
  return new Intl.NumberFormat("vi-VN").format(Math.round(amount)) + " đ";
}

function formatVnDate(dateStr: string | null): string {
  if (!dateStr) return "—";
  const parts = dateStr.slice(0, 10).split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : dateStr;
}

function formatVnDateTime(dateStr: string | null): string {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return formatVnDate(dateStr);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return formatVnDate(dateStr);
  }
}

export default function ApprovalsClient({
  initialDocs,
  initialFinances,
  initialSavedSignature,
  defaultSignerName,
}: {
  initialDocs: ApprovalDocumentDTO[];
  initialFinances: ApprovalFinanceDTO[];
  initialSavedSignature: SavedSignatureDTO | null;
  defaultSignerName: string;
}) {
  const router = useRouter();
  const [docs, setDocs] = useState<ApprovalDocumentDTO[]>(initialDocs);
  const [finances, setFinances] = useState<ApprovalFinanceDTO[]>(initialFinances);
  const [savedSignature, setSavedSignature] = useState<SavedSignatureDTO | null>(initialSavedSignature);
  const [activeTab, setActiveTab] = useState<"docs" | "finance" | "signed" | "signature">("docs");
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Read & E-Sign modal
  const [signDoc, setSignDoc] = useState<ApprovalDocumentDTO | null>(null);
  const [signerName, setSignerName] = useState(
    initialSavedSignature?.signerName || defaultSignerName || "Nguyễn Đình Thanh"
  );
  const [signerTitle, setSignerTitle] = useState(
    initialSavedSignature?.signerTitle || "Tổng Giám đốc"
  );
  const [inkColor, setInkColor] = useState<"#1d4ed8" | "#0f172a">("#1d4ed8");
  const [useSavedSig, setUseSavedSig] = useState(Boolean(initialSavedSignature));
  const [uploadedSigUrl, setUploadedSigUrl] = useState<string | null>(null);
  const [signing, setSigning] = useState(false);

  // HTML5 Canvas state for smooth mouse + touch drawing
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const hasDrawnRef = useRef(false);

  const clearCanvas = () => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    hasDrawnRef.current = false;
    setUploadedSigUrl(null);
  };

  useEffect(() => {
    hasDrawnRef.current = false;
  }, [signDoc, activeTab, useSavedSig]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const rect = c.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * c.width,
      y: ((e.clientY - rect.top) / rect.height) * c.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    if (!c) return;
    c.setPointerCapture(e.pointerId);
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const pt = getCanvasPoint(e);
    drawingRef.current = true;
    hasDrawnRef.current = true;
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;
    const pt = getCanvasPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const handleUploadSignatureFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setUploadedSigUrl(reader.result);
        setUseSavedSig(false);
        toast.success("Đã nạp ảnh chữ ký!");
      }
    };
    reader.readAsDataURL(file);
  };

  const getCurrentSignatureDataUrl = (): string | null => {
    if (useSavedSig && savedSignature?.signatureDataUrl) {
      return savedSignature.signatureDataUrl;
    }
    if (uploadedSigUrl) return uploadedSigUrl;
    if (canvasRef.current && hasDrawnRef.current) {
      return canvasRef.current.toDataURL("image/png");
    }
    return null;
  };

  // Filtered lists
  const pendingDocs = useMemo(
    () =>
      docs.filter(
        (d) =>
          d.approvalStatus === "Chờ duyệt" ||
          d.status === "Chờ ký" ||
          (d.status === "Bản nháp" && Boolean(d.contentHtml))
      ),
    [docs]
  );

  const pendingFinances = useMemo(
    () => finances.filter((f) => f.approvalStatus === "Chờ duyệt"),
    [finances]
  );

  const signedDocs = useMemo(
    () => docs.filter((d) => Boolean(extractESign(d.notes)) || d.status === "Đã ký bản gốc"),
    [docs]
  );

  const handleSaveReusableSignature = async () => {
    const dataUrl = uploadedSigUrl || (canvasRef.current && hasDrawnRef.current ? canvasRef.current.toDataURL("image/png") : null);
    if (!dataUrl) {
      toast.error("Vui lòng vẽ chữ ký hoặc tải ảnh chữ ký trước khi lưu!");
      return;
    }
    setSigning(true);
    try {
      const res = await fetch("/api/admin/documents", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "saveSignature",
          signatureDataUrl: dataUrl,
          signerName,
          signerTitle,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể lưu chữ ký!");
        return;
      }
      setSavedSignature({ signatureDataUrl: dataUrl, signerName, signerTitle });
      setUseSavedSig(true);
      toast.success("Đã lưu chữ ký điện tử mẫu của Giám đốc!");
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối máy chủ!");
    } finally {
      setSigning(false);
    }
  };

  const handleSignDocument = async () => {
    if (!signDoc) return;
    const dataUrl = getCurrentSignatureDataUrl();
    if (!dataUrl) {
      toast.error("Vui lòng vẽ chữ ký điện tử hoặc chọn chữ ký đã lưu!");
      return;
    }
    setSigning(true);
    try {
      const res = await fetch("/api/admin/documents", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "sign",
          id: signDoc.id,
          signatureDataUrl: dataUrl,
          signerName,
          signerTitle,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể ký hợp đồng!");
        return;
      }
      setDocs((prev) => prev.map((d) => (d.id === data.document.id ? data.document : d)));
      toast.success(`Đã ký điện tử & chốt bản chính "${signDoc.title}"!`);
      setSignDoc(null);
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối máy chủ!");
    } finally {
      setSigning(false);
    }
  };

  const handleDocApproveReject = async (doc: ApprovalDocumentDTO, action: "approve" | "reject") => {
    setBusyKey(`doc-${doc.id}`);
    try {
      const res = await fetch("/api/admin/documents", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: doc.id, action }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể cập nhật!");
        return;
      }
      setDocs((prev) => prev.map((d) => (d.id === doc.id ? data.document : d)));
      toast.success(action === "approve" ? "Đã phê duyệt hồ sơ!" : "Đã từ chối hồ sơ!");
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối!");
    } finally {
      setBusyKey(null);
    }
  };

  const handleFinanceApproveReject = async (f: ApprovalFinanceDTO, action: "approve" | "reject") => {
    setBusyKey(`fin-${f.id}`);
    try {
      const res = await fetch("/api/admin/finance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: f.id, action }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể phê duyệt!");
        return;
      }
      setFinances((prev) => prev.map((x) => (x.id === f.id ? data.record : x)));
      toast.success(action === "approve" ? "Đã phê duyệt phiếu Tài chính!" : "Đã từ chối phiếu Tài chính!");
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối!");
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Executive Summary Banner */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 shadow-2xs">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <FileSignature size={20} />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-amber-800">HĐ &amp; Giấy tờ chờ đọc / ký</div>
            <div className="text-xl font-extrabold text-slate-900">{pendingDocs.length}</div>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-3 shadow-2xs">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
            <Wallet size={20} />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-rose-800">Phiếu Tài chính chờ duyệt</div>
            <div className="text-xl font-extrabold text-slate-900">{pendingFinances.length}</div>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 shadow-2xs">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <ShieldCheck size={20} />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-emerald-800">HĐ đã ký bản chính / điện tử</div>
            <div className="text-xl font-extrabold text-slate-900">{signedDocs.length}</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-2xs">
        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab("docs")}
            className={`rounded-md px-3 py-1.5 transition-colors whitespace-nowrap ${
              activeTab === "docs" ? "bg-white text-[#C8102E] shadow-2xs" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            📄 HĐ chờ đọc &amp; ký ({pendingDocs.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("finance")}
            className={`rounded-md px-3 py-1.5 transition-colors whitespace-nowrap ${
              activeTab === "finance" ? "bg-white text-[#C8102E] shadow-2xs" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            💰 Phiếu Tài chính chờ duyệt ({pendingFinances.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("signed")}
            className={`rounded-md px-3 py-1.5 transition-colors whitespace-nowrap ${
              activeTab === "signed" ? "bg-white text-emerald-700 shadow-2xs" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            ✅ Đã ký &amp; Đã duyệt ({signedDocs.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("signature")}
            className={`rounded-md px-3 py-1.5 transition-colors whitespace-nowrap ${
              activeTab === "signature" ? "bg-white text-indigo-700 shadow-2xs" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            ✍️ Chữ ký điện tử Giám đốc
          </button>
        </div>
      </div>

      {/* TAB 1: PENDING CONTRACTS / DOCUMENTS */}
      {activeTab === "docs" && (
        <div className="space-y-3">
          {pendingDocs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white py-12 px-5 text-center space-y-2">
              <CheckCircle2 size={32} className="mx-auto text-emerald-500" />
              <div className="text-sm font-bold text-slate-800">Không có hợp đồng / giấy tờ nào đang chờ duyệt hay chờ ký!</div>
              <p className="text-xs text-slate-500">
                Khi nhân viên tạo hợp đồng mới hoặc chuyển sang &ldquo;Chờ ký&rdquo;, hồ sơ sẽ tự động hiện tại đây để Giám đốc đọc và ký điện tử.
              </p>
            </div>
          ) : (
            pendingDocs.map((doc) => (
              <div
                key={doc.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {doc.code && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono font-bold text-slate-600">
                          {doc.code}
                        </span>
                      )}
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                        {doc.category}
                      </span>
                      {doc.approvalStatus === "Chờ duyệt" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          <Clock size={10} /> Chờ Giám đốc duyệt
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 text-sm sm:text-base font-bold text-slate-900 leading-snug">
                      {doc.title}
                    </h3>
                    {doc.partyName && (
                      <div className="text-xs text-slate-600">Đối tác / Nhân sự: <strong>{doc.partyName}</strong></div>
                    )}
                    <div className="mt-1 text-[11px] text-slate-400">
                      Trình bởi <strong className="text-slate-600">@{doc.createdBy || "admin"}</strong> • {formatVnDateTime(doc.createdAt)}
                      {doc.feeVnd > 0 ? ` • Giá trị: ${formatVnd(doc.feeVnd)}` : ""}
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                    {doc.status}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-2.5">
                  <Link
                    href="/admin/documents"
                    className="mr-auto inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
                  >
                    Mở trong Kho Giấy tờ <ExternalLink size={12} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setSignDoc(doc);
                      setUseSavedSig(Boolean(savedSignature));
                      setUploadedSigUrl(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8102E] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#a60d26]"
                  >
                    <PenTool size={13} /> Đọc &amp; Ký điện tử
                  </button>
                  {doc.approvalStatus === "Chờ duyệt" && (
                    <>
                      <button
                        type="button"
                        disabled={busyKey === `doc-${doc.id}`}
                        onClick={() => handleDocApproveReject(doc, "approve")}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        <CheckCircle2 size={13} /> Duyệt
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === `doc-${doc.id}`}
                        onClick={() => handleDocApproveReject(doc, "reject")}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100 disabled:opacity-60"
                      >
                        <XCircle size={13} /> Từ chối
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 2: PENDING FINANCE APPROVALS */}
      {activeTab === "finance" && (
        <div className="space-y-3">
          {pendingFinances.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white py-12 px-5 text-center space-y-2">
              <CheckCircle2 size={32} className="mx-auto text-emerald-500" />
              <div className="text-sm font-bold text-slate-800">Tất cả phiếu Tài chính đã được duyệt!</div>
              <p className="text-xs text-slate-500">
                Khi nhân viên tạo phiếu Thu/Chi mới, phiếu sẽ tự hiện ở đây để Giám đốc kiểm tra và duyệt chi.
              </p>
            </div>
          ) : (
            pendingFinances.map((f) => (
              <div key={f.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          f.type === "THU" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {f.type}
                      </span>
                      {f.code && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono font-bold text-slate-600">
                          {f.code}
                        </span>
                      )}
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                        {f.category}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-bold text-slate-900">{f.title}</h3>
                    <div className="mt-1 text-[11px] text-slate-400">
                      Tạo bởi <strong className="text-slate-600">@{f.createdBy || "admin"}</strong> • {formatVnDateTime(f.createdAt)}
                      {f.dueDate ? ` • Hạn TT: ${formatVnDate(f.dueDate)}` : ""}
                    </div>
                  </div>
                  <div className={`text-base font-extrabold ${f.type === "THU" ? "text-emerald-600" : "text-rose-600"}`}>
                    {f.type === "THU" ? "+" : "-"}{formatVnd(f.amountVnd)}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-2.5">
                  <Link href="/admin/finance" className="mr-auto inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800">
                    Mở Sổ Tài chính <ExternalLink size={12} />
                  </Link>
                  <button
                    type="button"
                    disabled={busyKey === `fin-${f.id}`}
                    onClick={() => handleFinanceApproveReject(f, "approve")}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <CheckCircle2 size={13} /> Phê duyệt
                  </button>
                  <button
                    type="button"
                    disabled={busyKey === `fin-${f.id}`}
                    onClick={() => handleFinanceApproveReject(f, "reject")}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100 disabled:opacity-60"
                  >
                    <XCircle size={13} /> Từ chối
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: RECENTLY SIGNED / APPROVED */}
      {activeTab === "signed" && (
        <div className="space-y-3">
          {signedDocs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white py-10 text-center text-sm text-slate-400">
              Chưa có hợp đồng nào được ký.
            </div>
          ) : (
            signedDocs.map((doc) => {
              const eSign = extractESign(doc.notes);
              return (
                <div key={doc.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {doc.code && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono font-bold text-slate-600">
                          {doc.code}
                        </span>
                      )}
                      {eSign ? (
                        <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                          ✍️ Đã ký điện tử
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          ✓ Đã ký bản gốc
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-bold text-slate-900">{doc.title}</div>
                    <div className="text-[11px] text-slate-500">
                      {eSign
                        ? `Ký bởi ${eSign.signerName} (${eSign.signerTitle}) lúc ${formatVnDateTime(eSign.signedAt)}`
                        : `Duyệt bởi @${doc.approvedBy || "admin"} • Ngày ký: ${formatVnDate(doc.signedDate)}`}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 self-end sm:self-center">
                    {eSign?.signatureDataUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={eSign.signatureDataUrl}
                        alt="Chữ ký điện tử"
                        className="h-12 w-28 rounded-lg border border-slate-200 bg-slate-50 object-contain p-1"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSignDoc(doc);
                        setUseSavedSig(Boolean(savedSignature));
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Eye size={13} /> Xem / Ký lại
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 4: DIRECTOR'S SAVED E-SIGNATURE MANAGER */}
      {activeTab === "signature" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4 max-w-2xl">
          <div>
            <h2 className="text-base font-bold text-slate-900">Thiết lập Chữ ký điện tử của Giám đốc</h2>
            <p className="text-xs text-slate-500">
              Vẽ trực tiếp bằng chuột / ngón tay / bút iPad hoặc tải ảnh chữ ký PNG nền trong để dùng nhanh khi ký hợp đồng Online (tự in lên bản PDF A4).
            </p>
          </div>

          {savedSignature && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-emerald-800">Chữ ký đang lưu sẵn</div>
                <div className="text-xs text-slate-600">
                  {savedSignature.signerName} — {savedSignature.signerTitle}
                </div>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={savedSignature.signatureDataUrl}
                alt="Saved Director Signature"
                className="h-16 w-44 rounded-lg border border-emerald-200 bg-white object-contain p-1.5"
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Họ tên người ký</label>
              <input
                type="text"
                value={signerName}
                onChange={(e) => setSignerName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-[#C8102E]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Chức danh</label>
              <input
                type="text"
                value={signerTitle}
                onChange={(e) => setSignerTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">Khung vẽ chữ ký mới</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInkColor("#1d4ed8")}
                  className={`h-5 w-5 rounded-full bg-blue-700 ring-2 ${inkColor === "#1d4ed8" ? "ring-blue-400 ring-offset-1" : "ring-transparent"}`}
                  title="Mực xanh ký chuẩn"
                />
                <button
                  type="button"
                  onClick={() => setInkColor("#0f172a")}
                  className={`h-5 w-5 rounded-full bg-slate-900 ring-2 ${inkColor === "#0f172a" ? "ring-slate-400 ring-offset-1" : "ring-transparent"}`}
                  title="Mực đen"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100">
                  <UploadCloud size={12} /> Tải ảnh chữ ký
                  <input type="file" accept="image/*" onChange={handleUploadSignatureFile} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={clearCanvas}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <Eraser size={12} /> Xóa vẽ lại
                </button>
              </div>
            </div>

            {uploadedSigUrl ? (
              <div className="flex h-44 items-center justify-center rounded-xl border-2 border-dashed border-indigo-200 bg-slate-50 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={uploadedSigUrl} alt="Uploaded signature" className="max-h-36 object-contain" />
              </div>
            ) : (
              <canvas
                ref={canvasRef}
                width={600}
                height={180}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="w-full h-44 touch-none cursor-crosshair rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70"
              />
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={signing}
              onClick={handleSaveReusableSignature}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8102E] px-4 py-2 text-xs font-bold text-white hover:bg-[#a60d26] disabled:opacity-60"
            >
              {signing ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              Lưu làm Chữ ký mẫu Giám đốc
            </button>
          </div>
        </div>
      )}

      {/* READ CONTRACT & E-SIGN MODAL */}
      {signDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-4 backdrop-blur-xs">
          <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b bg-slate-900 px-5 py-4 text-white">
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold truncate">Đọc &amp; Ký điện tử — {signDoc.title}</h2>
                <p className="text-[11px] text-slate-400 truncate">
                  {signDoc.code || "—"} • Trình bởi @{signDoc.createdBy || "admin"} • {signDoc.partyName || "—"}
                </p>
              </div>
              <button type="button" onClick={() => setSignDoc(null)} className="rounded-lg p-1 text-slate-400 hover:text-white">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Contract Content Reader */}
              <div>
                <div className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Toàn văn nội dung hợp đồng / hồ sơ
                </div>
                {signDoc.contentHtml ? (
                  <div className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 font-sans text-xs sm:text-sm leading-relaxed text-slate-800">
                    {signDoc.contentHtml}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-xs text-slate-500">
                    Hồ sơ này là file đính kèm (không có văn bản soạn online). Anh có thể bấm mở bên Kho Giấy tờ để xem bản scan PDF rồi quay lại ký duyệt.
                  </div>
                )}
              </div>

              {/* E-Signature Pad Area */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-indigo-900">
                    ✍️ Chữ ký điện tử Ban Giám đốc
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {savedSignature && (
                      <button
                        type="button"
                        onClick={() => setUseSavedSig((v) => !v)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                          useSavedSig
                            ? "bg-emerald-600 text-white"
                            : "border border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        {useSavedSig ? "✓ Đang dùng chữ ký mẫu" : "Dùng chữ ký đã lưu"}
                      </button>
                    )}
                    {!useSavedSig && (
                      <>
                        <button
                          type="button"
                          onClick={() => setInkColor("#1d4ed8")}
                          className={`h-5 w-5 rounded-full bg-blue-700 ring-2 ${inkColor === "#1d4ed8" ? "ring-blue-400 ring-offset-1" : "ring-transparent"}`}
                        />
                        <button
                          type="button"
                          onClick={() => setInkColor("#0f172a")}
                          className={`h-5 w-5 rounded-full bg-slate-900 ring-2 ${inkColor === "#0f172a" ? "ring-slate-400 ring-offset-1" : "ring-transparent"}`}
                        />
                        <button
                          type="button"
                          onClick={clearCanvas}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600"
                        >
                          <Eraser size={12} /> Xóa vẽ lại
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={signerName}
                    onChange={(e) => setSignerName(e.target.value)}
                    placeholder="Họ tên người ký"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold outline-none focus:border-[#C8102E]"
                  />
                  <input
                    type="text"
                    value={signerTitle}
                    onChange={(e) => setSignerTitle(e.target.value)}
                    placeholder="Chức danh (VD: Tổng Giám đốc)"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#C8102E]"
                  />
                </div>

                {useSavedSig && savedSignature ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-emerald-200 bg-white p-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={savedSignature.signatureDataUrl}
                      alt="Chữ ký mẫu"
                      className="max-h-28 object-contain"
                    />
                    <div className="mt-1 text-[11px] font-semibold text-slate-700">
                      {signerName} — {signerTitle}
                    </div>
                  </div>
                ) : (
                  <canvas
                    ref={canvasRef}
                    width={640}
                    height={170}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    className="w-full h-40 touch-none cursor-crosshair rounded-xl border-2 border-dashed border-indigo-300 bg-white"
                  />
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t bg-slate-50 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setSignDoc(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={signing}
                onClick={handleSignDocument}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8102E] px-5 py-2 text-xs font-bold text-white hover:bg-[#a60d26] disabled:opacity-60"
              >
                {signing ? <Loader2 size={14} className="animate-spin" /> : <PenTool size={14} />}
                Ký điện tử &amp; Chốt bản chính
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
