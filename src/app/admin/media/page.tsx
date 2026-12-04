"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Image as ImageIcon,
  UploadCloud,
  Search,
  Filter,
  Copy,
  Check,
  Trash2,
  ExternalLink,
  RefreshCw,
  Folder,
  HardDrive,
  FileImage,
  ArrowLeft,
  Globe,
  Database,
  Layers
} from "lucide-react";

interface MediaItem {
  key: string;
  filename: string;
  folder: string;
  size: number;
  lastModified: string;
  url: string;
}

const FOLDER_OPTIONS = [
  { id: "all", label: "Tất cả ảnh", icon: "fa-cubes" },
  { id: "products", label: "Sản phẩm", icon: "fa-box" },
  { id: "services", label: "Dịch vụ", icon: "fa-gears" },
  { id: "banners", label: "Banners & Hero", icon: "fa-image" },
  { id: "partners", label: "Đối tác & Khách hàng", icon: "fa-handshake" },
  { id: "articles", label: "Tin tức & Bài viết", icon: "fa-newspaper" },
  { id: "about", label: "Giới thiệu công ty", icon: "fa-building" },
  { id: "staff", label: "Nhân sự", icon: "fa-users" },
  { id: "documents", label: "Giấy tờ & Hợp đồng", icon: "fa-file-signature" },
  { id: "certificates", label: "Giấy chứng nhận", icon: "fa-award" },
];

export default function AdminMediaPage() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [totalBytes, setTotalBytes] = useState(0);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedFolder, setSelectedFolder] = useState("all");
  const [uploadFolder, setUploadFolder] = useState("products");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<MediaItem | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch Media List
  const fetchMedia = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/media?folder=${selectedFolder}&q=${encodeURIComponent(search)}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
        setTotalBytes(data.totalBytes || 0);
      }
    } catch (err) {
      console.error("Fetch media failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedia();
  }, [selectedFolder]);

  // Handle Search on Submit/Debounce
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchMedia();
  };

  // Upload Files to S3
  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setUploadMessage(null);

    const formData = new FormData();
    formData.append("folder", uploadFolder);
    for (let i = 0; i < files.length; i++) {
      formData.append("files", files[i]);
    }

    try {
      const res = await fetch("/api/admin/media", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setUploadMessage({
          type: "success",
          text: `Tải lên thành công ${data.count} ảnh vào kho Synology NAS S3!`
        });
        fetchMedia();
        if (fileInputRef.current) fileInputRef.current.value = "";
      } else {
        setUploadMessage({
          type: "error",
          text: data.error || "Tải ảnh thất bại!"
        });
      }
    } catch (err: any) {
      setUploadMessage({
        type: "error",
        text: `Lỗi kết nối S3: ${err.message}`
      });
    } finally {
      setUploading(false);
    }
  };

  // Delete Media
  const handleDelete = async (key: string) => {
    if (!confirm(`Bạn có chắc muốn xóa ảnh này khỏi kho S3?\n${key}`)) return;

    try {
      const res = await fetch("/api/admin/media", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      if (res.ok) {
        setItems((prev) => prev.filter((item) => item.key !== key));
        if (previewItem?.key === key) setPreviewItem(null);
      } else {
        alert("Xóa ảnh thất bại!");
      }
    } catch (err) {
      alert("Lỗi kết nối khi xóa ảnh!");
    }
  };

  // Copy URL to clipboard
  const copyUrl = (url: string, key: string) => {
    navigator.clipboard.writeText(url).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2500);
    });
  };

  // Format File Size
  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  };

  // Drag and Drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleUploadFiles(e.dataTransfer.files);
    }
  };

  return (
    <div className="space-y-5 font-sans">
      {/* Main Content */}
      <div className="space-y-5">

          {/* Top Storage Statistics Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Total Images */}
            <div className="rounded-xl border bg-white p-4 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase">Tổng số ảnh lưu trữ</p>
                <h3 className="text-2xl font-bold text-slate-900 mt-1">{items.length} <span className="text-xs font-normal text-slate-400">tệp</span></h3>
              </div>
              <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <FileImage size={22} />
              </div>
            </div>

            {/* Card 2: Total Storage Used */}
            <div className="rounded-xl border bg-white p-4 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase">Dung lượng đã dùng</p>
                <h3 className="text-2xl font-bold text-amber-600 mt-1">{formatSize(totalBytes)}</h3>
              </div>
              <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <HardDrive size={22} />
              </div>
            </div>

            {/* Card 3: Storage Engine */}
            <div className="rounded-xl border bg-white p-4 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase">Máy Chủ Lưu Trữ</p>
                <h3 className="text-sm font-bold text-slate-800 mt-1">Synology NAS S3</h3>
                <p className="text-[10px] font-mono text-slate-400">192.168.1.102:9000</p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Database size={22} />
              </div>
            </div>

            {/* Card 4: Bucket Info */}
            <div className="rounded-xl border bg-white p-4 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase">S3 Bucket</p>
                <h3 className="text-sm font-bold font-mono text-indigo-600 mt-1">maintech-media</h3>
                <span className="inline-block mt-0.5 text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold">Public Read OK</span>
              </div>
              <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Layers size={22} />
              </div>
            </div>
          </div>

          {/* Upload Area (Drag & Drop Zone) */}
          <div className="rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/40 p-6 shadow-xs transition-colors hover:border-amber-400">
            <div
              className={`flex flex-col items-center justify-center text-center transition-all ${dragActive ? "scale-102 opacity-80" : ""}`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <div className="h-12 w-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-md mb-3">
                <UploadCloud size={28} />
              </div>

              <h3 className="text-base font-bold text-slate-800">
                Tải ảnh mới trực tiếp lên Kho S3 (Synology NAS)
              </h3>
              <p className="text-xs text-slate-500 max-w-md mt-1">
                Kéo thả file ảnh vào đây, hoặc bấm nút chọn file từ máy tính. Hỗ trợ định dạng PNG, JPG, WEBP, GIF, SVG.
              </p>

              {/* Folder Selector & Upload Button */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <div className="flex items-center gap-2 bg-white rounded-lg border px-3 py-1.5 shadow-xs">
                  <Folder size={14} className="text-amber-500" />
                  <span className="text-xs text-slate-500 font-medium">Lưu vào thư mục:</span>
                  <select
                    value={uploadFolder}
                    onChange={(e) => setUploadFolder(e.target.value)}
                    className="text-xs font-bold text-slate-800 bg-transparent outline-none cursor-pointer"
                  >
                    <option value="products">Sản phẩm (products)</option>
                    <option value="services">Dịch vụ (services)</option>
                    <option value="banners">Banners &amp; Quảng cáo</option>
                    <option value="partners">Đối tác (partners)</option>
                    <option value="articles">Tin tức (articles)</option>
                    <option value="about">Giới thiệu (about)</option>
                    <option value="certificates">Chứng chỉ (certificates)</option>
                  </select>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => handleUploadFiles(e.target.files)}
                  className="hidden"
                  id="mediaFileInput"
                />

                <label
                  htmlFor="mediaFileInput"
                  className={`px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm transition-all cursor-pointer flex items-center gap-2 ${uploading ? "opacity-50 pointer-events-none" : ""}`}
                >
                  <UploadCloud size={16} />
                  <span>{uploading ? "Đang tải lên S3..." : "Chọn ảnh từ máy tính"}</span>
                </label>
              </div>

              {/* Upload Status Message */}
              {uploadMessage && (
                <div className={`mt-3 text-xs font-semibold px-3 py-1.5 rounded-lg ${uploadMessage.type === "success" ? "bg-emerald-100 text-emerald-800 border border-emerald-300" : "bg-rose-100 text-rose-800 border border-rose-300"}`}>
                  {uploadMessage.text}
                </div>
              )}
            </div>
          </div>

          {/* Filters & Search Toolbar */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            {/* Folder Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              {FOLDER_OPTIONS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setSelectedFolder(f.id)}
                  className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                    selectedFolder === f.id
                      ? "bg-amber-500 text-white shadow-xs"
                      : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                  }`}
                >
                  <span>{f.label}</span>
                </button>
              ))}
            </div>

            {/* Search Input */}
            <form onSubmit={handleSearchSubmit} className="relative min-w-[240px]">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm tên ảnh..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border bg-white text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
              />
            </form>
          </div>

          {/* Photo Gallery Grid */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400">
              <RefreshCw size={28} className="animate-spin text-amber-500 mb-2" />
              <p className="text-xs font-medium">Đang tải danh sách ảnh từ kho S3...</p>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border bg-white p-12 text-center text-slate-400 shadow-xs">
              <ImageIcon size={40} className="mx-auto text-slate-300 mb-2" />
              <h4 className="text-sm font-bold text-slate-700">Chưa có hình ảnh nào trong thư mục này</h4>
              <p className="text-xs text-slate-400 mt-1">Kéo thả ảnh lên hoặc chọn thư mục khác để xem ảnh.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
              {items.map((item) => (
                <div
                  key={item.key}
                  className="group relative rounded-xl border bg-white overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  {/* Thumbnail */}
                  <div
                    onClick={() => setPreviewItem(item)}
                    className="relative aspect-square w-full bg-slate-100 cursor-pointer overflow-hidden flex items-center justify-center"
                  >
                    <img
                      src={item.url}
                      alt={item.filename}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      onError={(e) => {
                        // fallback if direct s3 fails
                        (e.target as HTMLElement).style.display = "none";
                      }}
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <span className="p-1.5 rounded-full bg-white/90 text-slate-800 text-xs shadow-xs hover:bg-white">
                        <ExternalLink size={14} />
                      </span>
                    </div>
                  </div>

                  {/* Card Info */}
                  <div className="p-2.5 space-y-1">
                    <p className="text-[11px] font-bold text-slate-800 truncate" title={item.filename}>
                      {item.filename}
                    </p>
                    <div className="flex items-center justify-between text-[9px] text-slate-400">
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 font-semibold text-slate-600 capitalize">
                        {item.folder}
                      </span>
                      <span>{formatSize(item.size)}</span>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                      <button
                        onClick={() => copyUrl(item.url, item.key)}
                        className={`text-[10px] font-bold flex items-center gap-1 transition-colors ${
                          copiedKey === item.key ? "text-emerald-600" : "text-amber-600 hover:text-amber-700"
                        }`}
                        title="Sao chép đường link S3 để dán vào bài viết"
                      >
                        {copiedKey === item.key ? (
                          <>
                            <Check size={12} /> <span>Đã copy!</span>
                          </>
                        ) : (
                          <>
                            <Copy size={12} /> <span>Copy Link</span>
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => handleDelete(item.key)}
                        className="text-slate-300 hover:text-rose-500 transition-colors p-1"
                        title="Xóa ảnh khỏi S3"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>

      {/* Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="relative max-w-3xl w-full rounded-2xl bg-white p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{previewItem.filename}</h3>
                <p className="text-[11px] text-slate-400">Thư mục: <span className="font-semibold text-slate-700">{previewItem.folder}</span> • Kích thước: {formatSize(previewItem.size)}</p>
              </div>
              <button
                onClick={() => setPreviewItem(null)}
                className="h-8 w-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold"
              >
                ✕
              </button>
            </div>

            <div className="max-h-[60vh] flex items-center justify-center bg-slate-900/5 rounded-xl overflow-hidden p-2">
              <img src={previewItem.url} alt={previewItem.filename} className="max-h-[55vh] object-contain rounded-lg" />
            </div>

            <div className="p-3 rounded-lg bg-slate-100 flex items-center justify-between gap-2">
              <div className="text-xs font-mono text-slate-600 truncate select-all">{previewItem.url}</div>
              <button
                onClick={() => copyUrl(previewItem.url, previewItem.key)}
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shrink-0 flex items-center gap-1.5 shadow-xs"
              >
                <Copy size={14} /> Sao chép Link
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
