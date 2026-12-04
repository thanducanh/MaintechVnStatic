"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { KeyRound, X, Settings, LogOut, Info, Database, Server, Users, MessageSquare, HardDrive, Link as LinkIcon, Github } from "lucide-react";
import { changePassword, logout } from "@/actions/auth";
import { getSystemInfo } from "@/actions/system";
import toast from "react-hot-toast";

export function SettingsDropdown() {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isSystemModalOpen, setIsSystemModalOpen] = useState(false);
  const [systemData, setSystemData] = useState<any>(null);
  
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function handlePasswordSubmit(formData: FormData) {
    const newPassword = String(formData.get("newPassword") || "");
    const confirmPassword = String(formData.get("confirmPassword") || "");
    if (newPassword !== confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp!");
      return;
    }

    setLoading(true);
    const res = await changePassword(formData);
    setLoading(false);

    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success("Cập nhật tài khoản thành công!");
      setIsPasswordModalOpen(false);
    }
  }

  const openPasswordModal = () => {
    setIsDropdownOpen(false);
    setIsPasswordModalOpen(true);
  };

  const openSystemModal = async () => {
    setIsDropdownOpen(false);
    setIsSystemModalOpen(true);
    const res = await getSystemInfo();
    if (res.success) {
      setSystemData(res.data);
    } else {
      toast.error("Không thể lấy thông tin hệ thống");
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        className="flex items-center justify-center p-2 rounded-full hover:bg-slate-100 transition-colors cursor-pointer text-slate-600"
        title="Cài đặt"
      >
        <Settings size={20} />
      </button>

      {isDropdownOpen && (
        <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-lg border border-slate-100 overflow-hidden z-50 py-1">
          <button 
            onClick={openSystemModal}
            className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
          >
            <Info size={16} className="text-blue-500" />
            Thông tin hệ thống
          </button>
          
          <button 
            onClick={openPasswordModal}
            className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
          >
            <KeyRound size={16} className="text-amber-500" />
            Cập nhật tài khoản
          </button>
          
          <div className="h-px bg-slate-100 my-1"></div>
          <form action={logout}>
            <button 
              type="submit"
              className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-slate-50 flex items-center gap-2 font-medium"
            >
              <LogOut size={16} />
              Đăng xuất
            </button>
          </form>
        </div>
      )}

      {/* Password Modal */}
      {mounted && isPasswordModalOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setIsPasswordModalOpen(false)}>
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center px-6 py-4 border-b">
              <h3 className="text-lg font-bold text-slate-800">Cập nhật tài khoản</h3>
              <button onClick={() => setIsPasswordModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            
            <form action={handlePasswordSubmit} className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Tên đăng nhập mới (Username)</label>
                  <input 
                    type="text" 
                    name="newUsername"
                    required
                    placeholder="vd: admin"
                    className="w-full px-3 py-2 border rounded-md outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Mật khẩu cũ (để xác nhận)</label>
                  <input 
                    type="password" 
                    name="oldPassword"
                    required
                    className="w-full px-3 py-2 border rounded-md outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Mật khẩu mới</label>
                  <input 
                    type="password" 
                    name="newPassword"
                    required
                    minLength={6}
                    placeholder="Ít nhất 6 ký tự"
                    className="w-full px-3 py-2 border rounded-md outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Xác nhận mật khẩu mới</label>
                  <input 
                    type="password" 
                    name="confirmPassword"
                    required
                    minLength={6}
                    placeholder="Nhập lại mật khẩu mới"
                    className="w-full px-3 py-2 border rounded-md outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>
              
              <div className="mt-6 flex justify-end gap-3">
                <button 
                  type="button" 
                  onClick={() => setIsPasswordModalOpen(false)} 
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition-colors text-sm"
                >
                  Hủy
                </button>
                <button 
                  type="submit" 
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors text-sm disabled:opacity-50"
                >
                  {loading ? "Đang xử lý..." : "Cập nhật tài khoản"}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* System Info Modal */}
      {mounted && isSystemModalOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setIsSystemModalOpen(false)}>
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center px-6 py-4 border-b">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Server size={20} className="text-indigo-600" />
                Thông tin hệ thống
              </h3>
              <button onClick={() => setIsSystemModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6 bg-slate-50 max-h-[75vh] overflow-y-auto">
              {!systemData ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Môi trường & cấu hình */}
                  <div className="bg-white p-4 rounded-lg border shadow-sm">
                    <h4 className="text-sm font-semibold text-slate-500 uppercase mb-3 border-b pb-2 flex items-center gap-2">
                      <Server size={16} /> Môi trường & cấu hình
                    </h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-slate-600">Máy chủ (Hosting):</span>
                        <span className="font-medium text-slate-900">{systemData.vercelStatus === "Local" ? "Local" : "Vercel (Production)"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Môi trường:</span>
                        <span className="font-medium text-slate-900 capitalize">{systemData.environment}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Next.js Version:</span>
                        <span className="font-medium text-slate-900">{systemData.nextVersion}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Node.js Version:</span>
                        <span className="font-medium text-slate-900">{systemData.nodeVersion}</span>
                      </div>
                    </div>
                  </div>

                  {/* Cơ sở dữ liệu */}
                  <div className="bg-white p-4 rounded-lg border shadow-sm">
                    <h4 className="text-sm font-semibold text-slate-500 uppercase mb-3 border-b pb-2 flex items-center gap-2">
                      <Database size={16} /> Cơ sở dữ liệu
                    </h4>
                    <div className="space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Loại DB:</span>
                        <span className="font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded">{systemData.database}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Trạng thái (Supabase):</span>
                        <span className={`font-medium ${systemData.dbConnected ? "text-emerald-600" : "text-red-600"}`}>
                          {systemData.dbConnected ? "Đang kết nối" : "Mất kết nối"}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-3 mt-2">
                        <div className="bg-slate-50 rounded p-3 border flex flex-col items-center justify-center">
                          <MessageSquare size={20} className="text-amber-500 mb-1" />
                          <span className="text-2xl font-bold text-slate-800">{systemData.stats.contacts}</span>
                          <span className="text-xs text-slate-500">Tin nhắn</span>
                        </div>
                        <div className="bg-slate-50 rounded p-3 border flex flex-col items-center justify-center">
                          <Users size={20} className="text-indigo-500 mb-1" />
                          <span className="text-2xl font-bold text-slate-800">{systemData.stats.admins}</span>
                          <span className="text-xs text-slate-500">Tài khoản</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Dung lượng database */}
                  <div className="bg-white p-4 rounded-lg border shadow-sm">
                    <h4 className="text-sm font-semibold text-slate-500 uppercase mb-3 border-b pb-2 flex items-center gap-2">
                      <HardDrive size={16} /> Dung lượng database
                    </h4>
                    {systemData.sizeError ? (
                       <div className="text-sm text-red-500 flex justify-between">
                         <span className="text-slate-600">Trạng thái:</span>
                         <span className="font-medium">Không thể kiểm tra</span>
                       </div>
                    ) : (
                      <div className="space-y-2 mt-3">
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-slate-600">Đã dùng:</span>
                          <span className="font-medium text-slate-900">
                            {(systemData.dbSizeMb || 0).toFixed(2)} MB / {systemData.dbLimitMb || 500} MB
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border">
                          <div 
                            className={`h-2.5 rounded-full transition-all duration-500 ${
                              (systemData.dbPercent || 0) >= 90 ? "bg-red-500" : (systemData.dbPercent || 0) >= 70 ? "bg-amber-400" : "bg-emerald-500"
                            }`} 
                            style={{ width: `${Math.min(systemData.dbPercent || 0, 100)}%` }}
                          ></div>
                        </div>
                        <div className="text-right text-xs text-slate-500 font-medium">
                          {(systemData.dbPercent || 0).toFixed(1)}%
                        </div>
                      </div>
                    )}
                  </div>

                </div>
              )}
            </div>
            
            <div className="px-6 py-4 border-t bg-white flex justify-end">
              <button 
                onClick={() => setIsSystemModalOpen(false)} 
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition-colors text-sm"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
