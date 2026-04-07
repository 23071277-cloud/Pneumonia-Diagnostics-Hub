import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { apiCall } from "@/lib/api";
import { Activity, Eye, EyeOff, Stethoscope, ShieldCheck, User } from "lucide-react";

export default function LoginPage() {
  const { login } = useAuth();
  const [, navigate] = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await apiCall<{ user: any; token: string }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      login(res.token, res.user);
      const role = res.user.role;
      navigate(role === "patient" ? "/patient/dashboard" : role === "doctor" ? "/doctor/dashboard" : "/admin/dashboard");
    } catch (err: any) {
      setError(err.message || "Đăng nhập thất bại");
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (e: string, p: string) => {
    setEmail(e);
    setPassword(p);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-950 via-blue-900 to-teal-900 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        {/* Left: Branding */}
        <div className="text-white space-y-6 hidden lg:block">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-500 rounded-2xl flex items-center justify-center">
              <Activity className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">PneumoCare</h1>
              <p className="text-blue-300 text-sm">Hệ thống chẩn đoán viêm phổi</p>
            </div>
          </div>
          <h2 className="text-3xl font-bold leading-tight">
            Chẩn đoán chính xác.<br />
            <span className="text-teal-400">Hỗ trợ thông minh.</span>
          </h2>
          <p className="text-blue-200 text-base leading-relaxed">
            Hệ thống tích hợp AI phân tích hình ảnh X-quang, quản lý lịch hẹn và hồ sơ bệnh án điện tử giúp bác sĩ ra quyết định chính xác và bệnh nhân tiếp cận y tế dễ dàng hơn.
          </p>
          <div className="grid grid-cols-3 gap-4">
            {[
              { icon: Stethoscope, label: "Bác sĩ chuyên khoa", desc: "Chẩn đoán có AI hỗ trợ" },
              { icon: User, label: "Bệnh nhân", desc: "Đặt lịch & xem kết quả" },
              { icon: ShieldCheck, label: "Bảo mật cao", desc: "Mã hóa dữ liệu" },
            ].map(({ icon: Icon, label, desc }) => (
              <div key={label} className="bg-white/10 rounded-xl p-3 backdrop-blur-sm">
                <Icon className="w-5 h-5 text-teal-400 mb-2" />
                <p className="text-xs font-semibold text-white">{label}</p>
                <p className="text-xs text-blue-300">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Login Form */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="flex items-center gap-2 mb-6 lg:hidden">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-gray-900">PneumoCare</span>
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-1">Chao mung tro lai</h2>
          <p className="text-gray-500 text-sm mb-6">Dang nhap vao tai khoan cua ban</p>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="email@example.com"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mat khau</label>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-10"
                  placeholder="••••••••"
                  required
                />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-3 text-gray-400">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors disabled:opacity-60"
            >
              {loading ? "Dang dang nhap..." : "Dang nhap"}
            </button>
          </form>

          <div className="mt-4 text-center text-sm text-gray-500">
            Ban la benh nhan moi?{" "}
            <Link href="/register" className="text-blue-600 hover:underline font-medium">
              Dang ky tai khoan
            </Link>
          </div>

          {/* Quick login shortcuts */}
          <div className="mt-6 pt-6 border-t border-gray-100">
            <p className="text-xs text-gray-400 mb-3 text-center">Tai khoan demo</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Admin", email: "admin@hospital.vn", pw: "admin123", color: "bg-purple-50 border-purple-200 text-purple-700" },
                { label: "Bac si", email: "bs.nguyen@hospital.vn", pw: "doctor123", color: "bg-blue-50 border-blue-200 text-blue-700" },
                { label: "Benh nhan", email: "patient1@gmail.com", pw: "patient123", color: "bg-teal-50 border-teal-200 text-teal-700" },
              ].map(item => (
                <button
                  key={item.label}
                  onClick={() => quickLogin(item.email, item.pw)}
                  className={`text-xs border rounded-lg px-2 py-2 font-medium transition-colors hover:opacity-80 ${item.color}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
