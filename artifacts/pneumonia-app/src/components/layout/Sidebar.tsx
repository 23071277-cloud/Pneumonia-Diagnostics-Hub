import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, Calendar, FileText, Stethoscope, MessageSquare,
  CreditCard, User, Users, Activity, LogOut, Settings, ClipboardList,
  Search, PillIcon, Image, ShieldCheck, ChevronRight
} from "lucide-react";

const patientNav = [
  { href: "/patient/dashboard", label: "Trang chủ", icon: LayoutDashboard },
  { href: "/patient/appointments", label: "Lịch hẹn", icon: Calendar },
  { href: "/patient/records", label: "Hồ sơ bệnh án", icon: FileText },
  { href: "/patient/xray-results", label: "Kết quả X-quang", icon: Image },
  { href: "/patient/symptoms", label: "Khai triệu chứng", icon: ClipboardList },
  { href: "/patient/prescriptions", label: "Đơn thuốc", icon: PillIcon },
  { href: "/patient/messages", label: "Tư vấn bác sĩ", icon: MessageSquare },
  { href: "/patient/payments", label: "Thanh toán", icon: CreditCard },
  { href: "/patient/profile", label: "Hồ sơ cá nhân", icon: User },
];

const doctorNav = [
  { href: "/doctor/dashboard", label: "Trang chủ", icon: LayoutDashboard },
  { href: "/doctor/patients", label: "Danh sách bệnh nhân", icon: Users },
  { href: "/doctor/appointments", label: "Lịch hẹn", icon: Calendar },
  { href: "/doctor/xray-analysis", label: "Phân tích X-quang AI", icon: Stethoscope },
  { href: "/doctor/medical-records", label: "Hồ sơ bệnh án", icon: FileText },
  { href: "/doctor/prescriptions", label: "Kê đơn thuốc", icon: PillIcon },
  { href: "/doctor/messages", label: "Tư vấn trực tuyến", icon: MessageSquare },
];

const adminNav = [
  { href: "/admin/dashboard", label: "Trang chủ", icon: LayoutDashboard },
  { href: "/admin/users", label: "Quản lý người dùng", icon: Users },
  { href: "/admin/appointments", label: "Quản lý lịch hẹn", icon: Calendar },
  { href: "/admin/audit-logs", label: "Nhật ký hệ thống", icon: ShieldCheck },
  { href: "/admin/messages", label: "Hỗ trợ chat", icon: MessageSquare },
];

export function Sidebar() {
  const { user, logout } = useAuth();
  const [location] = useLocation();

  const navItems = user?.role === "patient" ? patientNav :
    user?.role === "doctor" ? doctorNav : adminNav;

  const roleLabel = user?.role === "patient" ? "Bệnh nhân" :
    user?.role === "doctor" ? "Bác sĩ" : "Quản trị viên";

  const roleColor = user?.role === "patient" ? "bg-teal-500" :
    user?.role === "doctor" ? "bg-blue-500" : "bg-purple-500";

  return (
    <div className="w-64 min-h-screen bg-sidebar flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-sidebar-border">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-8 h-8 rounded-lg bg-blue-500 flex items-center justify-center">
            <Activity className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-bold text-white text-sm leading-tight">PneumoCare</p>
            <p className="text-xs text-sidebar-foreground/60">Hệ thống chẩn đoán</p>
          </div>
        </div>
      </div>

      {/* User Info */}
      <div className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-sidebar-accent flex items-center justify-center text-white font-semibold text-sm">
            {user?.fullName?.charAt(0) ?? "U"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">{user?.fullName}</p>
            <span className={cn("text-xs px-2 py-0.5 rounded-full text-white font-medium", roleColor)}>
              {roleLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 overflow-y-auto">
        <div className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href || location.startsWith(item.href + "/");
            return (
              <Link key={item.href} href={item.href}>
                <div className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer",
                  isActive
                    ? "bg-sidebar-primary text-white"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-white"
                )}>
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  {isActive && <ChevronRight className="w-3 h-3" />}
                </div>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-sidebar-border">
        <button
          onClick={logout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-sidebar-foreground/80 hover:bg-red-900/30 hover:text-red-400 transition-all w-full"
        >
          <LogOut className="w-4 h-4" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </div>
  );
}
