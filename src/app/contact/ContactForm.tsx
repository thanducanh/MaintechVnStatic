// 📍 File: src/app/contact/ContactForm.tsx
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Loader2, ShieldCheck, RefreshCw } from "lucide-react";

interface ContactFormProps {
  title: string;
  subtitle: string;
  submitText: string;
  successMsg: string;
  compact?: boolean;
}

export default function ContactForm({
  title,
  subtitle,
  submitText,
  successMsg,
  compact = false,
}: ContactFormProps) {
  const [formState, setFormState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  // 4-Layer HMAC-Signed Anti-Spam State
  const [honeypot, setHoneypot] = useState("");
  const [humanChecked, setHumanChecked] = useState(false);
  const [challenge, setChallenge] = useState<{ a: number; b: number; token: string }>({
    a: 0,
    b: 0,
    token: "",
  });
  const [loadingChallenge, setLoadingChallenge] = useState(false);
  const [humanAnswer, setHumanAnswer] = useState("");

  const fetchChallenge = useCallback(async () => {
    setLoadingChallenge(true);
    try {
      const res = await fetch("/api/public-contact", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setChallenge({ a: Number(data.a), b: Number(data.b), token: String(data.token || "") });
        setHumanAnswer("");
      }
    } catch {
      // ignore transient network errors
    } finally {
      setLoadingChallenge(false);
    }
  }, []);

  useEffect(() => {
    fetchChallenge();
  }, [fetchChallenge]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg("");

    if (!humanChecked) {
      setFormState("error");
      setErrorMsg("Vui lòng tick xác nhận 'Tôi không phải là người máy' trước khi gửi.");
      return;
    }

    if (!challenge.token || Number(humanAnswer.trim()) !== challenge.a + challenge.b) {
      setFormState("error");
      setErrorMsg(
        `Kết quả xác thực chưa đúng (${challenge.a} + ${challenge.b} = ?). Vui lòng nhập lại!`
      );
      return;
    }

    setFormState("loading");
    const formEl = e.currentTarget;
    const fd = new FormData(formEl);

    const companyVal = String(fd.get("company") || "").trim();
    const serviceTypeVal = String(fd.get("service_type") || "").trim();
    const combinedInterest = [serviceTypeVal, companyVal].filter(Boolean).join(" — ");

    try {
      const res = await fetch("/api/public-contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(fd.get("name") || ""),
          email: String(fd.get("email") || ""),
          phone: String(fd.get("phone") || ""),
          service_interest: combinedInterest,
          message: String(fd.get("message") || ""),
          website_url: honeypot,
          humanChecked,
          challengeToken: challenge.token,
          humanAnswer: humanAnswer.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFormState("error");
        setErrorMsg(data.error || "Không thể gửi yêu cầu. Vui lòng thử lại!");
        fetchChallenge();
        return;
      }

      setFormState("success");
      formEl.reset();
      setHumanChecked(false);
      setHumanAnswer("");
      fetchChallenge();
      setTimeout(() => setFormState("idle"), 8000);
    } catch {
      setFormState("error");
      setErrorMsg("Lỗi kết nối mạng. Vui lòng gọi Hotline 0918 458 399 để được hỗ trợ ngay.");
    }
  };

  return (
    <div className="relative">
      {title && (
        <div className={compact ? "mb-5 text-left" : "mb-8 text-center"}>
          <h3 className={compact ? "mb-1 text-lg font-extrabold uppercase tracking-tight text-[#071b49]" : "mb-2 text-2xl font-bold uppercase tracking-tight text-slate-900 sm:text-3xl"}>
            {title}
          </h3>
          {subtitle && <p className={compact ? "text-xs leading-5 text-slate-500" : "text-sm font-medium text-slate-500"}>{subtitle}</p>}
        </div>
      )}

      <form onSubmit={handleSubmit} className={compact ? "space-y-3.5" : "space-y-5"}>
        {/* Lớp 1: Honeypot ẩn hoàn toàn với người thật, chỉ bẫy bot tự động */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            left: "-9999px",
            width: "1px",
            height: "1px",
            overflow: "hidden",
          }}
        >
          <label htmlFor="website_url">Website</label>
          <input
            id="website_url"
            name="website_url"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        <div className={compact ? "grid grid-cols-1 gap-3.5" : "grid grid-cols-1 gap-5 md:grid-cols-2"}>
          <input
            name="name"
            required
            placeholder="Họ và tên *"
            className="w-full rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-[#C8102E] focus:bg-white"
          />
          <input
            name="email"
            type="email"
            placeholder="Email *"
            required
            className="w-full rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-[#C8102E] focus:bg-white"
          />
        </div>

        <div className={compact ? "grid grid-cols-1 gap-3.5" : "grid grid-cols-1 gap-5 md:grid-cols-2"}>
          <input
            name="phone"
            required
            type="tel"
            placeholder="Số điện thoại *"
            className="w-full rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-[#C8102E] focus:bg-white"
          />
          <input
            name="company"
            placeholder="Tên công ty / Cảng / Nhà máy"
            className="w-full rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-[#C8102E] focus:bg-white"
          />
        </div>

        <select
          name="service_type"
          required
          defaultValue=""
          className="w-full rounded-md border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm font-medium text-slate-800 outline-none transition-all focus:border-[#C8102E] focus:bg-white"
        >
          <option value="" disabled>
            Chọn nhu cầu / Loại dịch vụ quan tâm *
          </option>
          <option value="Bảo trì định kỳ (AMC) — Cảng biển / Nhà máy">
            Bảo trì định kỳ (AMC) — Cảng biển / Nhà máy
          </option>
          <option value="Ứng cứu & Sửa chữa sự cố khẩn cấp 24/7">
            Ứng cứu &amp; Sửa chữa sự cố khẩn cấp 24/7
          </option>
          <option value="Cung cấp & Thay thế phụ tùng OEM chính hãng">
            Cung cấp &amp; Thay thế phụ tùng OEM chính hãng
          </option>
          <option value="Khảo sát, Đại tu & Nâng cấp (PLC / Biến tần / Spreader)">
            Khảo sát, Đại tu &amp; Nâng cấp (PLC / Biến tần / Spreader)
          </option>
          <option value="Lắp đặt & Hiệu chuẩn thiết bị nâng hạ / Cầu trục">
            Lắp đặt &amp; Hiệu chuẩn thiết bị nâng hạ / Cầu trục
          </option>
          <option value="Yêu cầu Hồ sơ năng lực & Hợp tác nhà thầu">
            Yêu cầu Hồ sơ năng lực &amp; Hợp tác nhà thầu
          </option>
          <option value="Khác">Yêu cầu kỹ thuật khác</option>
        </select>

        <textarea
          name="message"
          required
          rows={5}
          placeholder="Nội dung yêu cầu *"
          className="w-full resize-none rounded-md border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm font-medium text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-[#C8102E] focus:bg-white"
        />

        {/* Khung Xác thực bảo mật chuẩn doanh nghiệp */}
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3.5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex cursor-pointer select-none items-center gap-3">
              <input
                type="checkbox"
                checked={humanChecked}
                onChange={(e) => setHumanChecked(e.target.checked)}
                className="h-5 w-5 cursor-pointer rounded border-slate-300 accent-[#C8102E]"
              />
              <span className="text-sm font-semibold text-slate-800">
                Tôi không phải là người máy
              </span>
            </label>

            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <ShieldCheck size={16} className="text-emerald-600" />
              <span>Xác thực bảo mật</span>
            </div>
          </div>

          {humanChecked && (
            <div className="mt-3 flex flex-wrap items-center gap-2.5 border-t border-slate-200 pt-3">
              <span className="text-xs font-semibold text-slate-600">
                Xác nhận nhanh:
              </span>
              <span className="rounded-md border border-slate-200 bg-white px-3 py-1.5 font-mono text-sm font-black text-slate-900">
                {loadingChallenge || !challenge.token ? "..." : `${challenge.a} + ${challenge.b} = ?`}
              </span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                required
                value={humanAnswer}
                onChange={(e) => setHumanAnswer(e.target.value.replace(/[^\d]/g, ""))}
                placeholder="Nhập kết quả"
                className="w-36 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-900 outline-none focus:border-[#C8102E]"
              />
              <button
                type="button"
                onClick={fetchChallenge}
                title="Đổi phép tính khác"
                className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-slate-300 hover:text-slate-800"
              >
                <RefreshCw size={14} className={loadingChallenge ? "animate-spin" : ""} />
              </button>
            </div>
          )}
        </div>

        {formState === "success" && (
          <div className="flex items-center gap-3 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">
            <CheckCircle2 size={18} className="shrink-0" /> {successMsg}
          </div>
        )}

        {formState === "error" && (
          <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-600">
            {errorMsg}
          </div>
        )}

        <div className="flex justify-center pt-2">
          <button
            type="submit"
            disabled={formState === "loading"}
            className="flex items-center justify-center gap-2.5 rounded-md bg-[#C8102E] px-10 py-4 text-xs font-bold uppercase tracking-wider text-white transition-all duration-300 hover:bg-slate-900 disabled:opacity-50"
          >
            {formState === "loading" && <Loader2 size={15} className="animate-spin" />}
            {formState === "loading" ? "ĐANG GỬI..." : submitText}
          </button>
        </div>
      </form>
    </div>
  );
}
