import { AppLayout } from "@/components/layout/AppLayout";
import { useGetDashboardStats } from "@workspace/api-client-react";
import { Users, Calendar, Activity, FileText, ShieldCheck, TrendingUp } from "lucide-react";
import { Link } from "wouter";

function StatCard({ title, value, icon: Icon, bg, color, change }: any) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${bg}`}>
          <Icon className={`w-5 h-5 ${color}`} />
        </div>
        {change !== undefined && (
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full flex items-center gap-1 ${change >= 0 ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"}`}>
            <TrendingUp className="w-3 h-3" />
            {change >= 0 ? "+" : ""}{change}%
          </span>
        )}
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-sm text-gray-500 mt-0.5">{title}</p>
    </div>
  );
}

export default function AdminDashboard() {
  const { data: stats } = useGetDashboardStats();

  return (
    <AppLayout allowedRoles={["admin"]}>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tong quan he thong</h1>
          <p className="text-sm text-gray-500">Bao cao hoat dong toan bo he thong PneumoCare</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Tong nguoi dung" value={stats?.totalUsers ?? 0} icon={Users} bg="bg-blue-50" color="text-blue-600" change={12} />
          <StatCard title="Tong lich hen" value={stats?.totalAppointments ?? 0} icon={Calendar} bg="bg-teal-50" color="text-teal-600" change={8} />
          <StatCard title="Ket qua X-quang" value={stats?.totalXrayResults ?? 0} icon={Activity} bg="bg-purple-50" color="text-purple-600" change={24} />
          <StatCard title="Ho so benh an" value={stats?.totalMedicalRecords ?? 0} icon={FileText} bg="bg-orange-50" color="text-orange-600" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* System Status */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h2 className="font-semibold text-gray-900 mb-4">Trang thai he thong</h2>
            <div className="space-y-3">
              {[
                { label: "API Server", status: "Hoat dong", ok: true },
                { label: "Co so du lieu PostgreSQL", status: "Hoat dong", ok: true },
                { label: "AI Phan tich X-quang", status: "Hoat dong", ok: true },
                { label: "He thong thanh toan", status: "Mo phong", ok: true },
                { label: "Dich vu tin nhan", status: "Hoat dong", ok: true },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm text-gray-700">{item.label}</span>
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${item.ok ? "bg-green-500" : "bg-red-500"}`} />
                    <span className={`text-xs font-medium ${item.ok ? "text-green-600" : "text-red-600"}`}>{item.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Role Summary */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h2 className="font-semibold text-gray-900 mb-4">Phan bo nguoi dung</h2>
            <div className="space-y-3">
              {[
                { role: "Benh nhan", count: stats?.usersByRole?.patient ?? 0, color: "bg-teal-500", text: "text-teal-700", bg: "bg-teal-50" },
                { role: "Bac si", count: stats?.usersByRole?.doctor ?? 0, color: "bg-blue-500", text: "text-blue-700", bg: "bg-blue-50" },
                { role: "Quan tri vien", count: stats?.usersByRole?.admin ?? 0, color: "bg-purple-500", text: "text-purple-700", bg: "bg-purple-50" },
              ].map(item => (
                <div key={item.role} className={`flex items-center justify-between p-3 rounded-lg ${item.bg}`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${item.color}`} />
                    <span className={`text-sm font-medium ${item.text}`}>{item.role}</span>
                  </div>
                  <span className={`text-lg font-bold ${item.text}`}>{item.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Appointment Summary */}
          {stats?.appointmentsByStatus && (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <h2 className="font-semibold text-gray-900 mb-4">Trang thai lich hen</h2>
              <div className="space-y-2">
                {Object.entries(stats.appointmentsByStatus).map(([status, count]) => {
                  const labels: Record<string, string> = { pending: "Cho xac nhan", confirmed: "Da xac nhan", completed: "Hoan thanh", cancelled: "Da huy" };
                  const colors: Record<string, string> = { pending: "bg-yellow-400", confirmed: "bg-blue-400", completed: "bg-green-400", cancelled: "bg-red-400" };
                  const total = Object.values(stats.appointmentsByStatus).reduce((s, v) => s + v, 0);
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                  return (
                    <div key={status}>
                      <div className="flex justify-between text-xs text-gray-600 mb-1">
                        <span>{labels[status] ?? status}</span>
                        <span className="font-semibold">{count} ({pct}%)</span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${colors[status] ?? "bg-gray-400"}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quick Actions */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h2 className="font-semibold text-gray-900 mb-4">Quan tri nhanh</h2>
            <div className="space-y-2">
              {[
                { href: "/admin/users", label: "Quan ly tai khoan nguoi dung", icon: Users, color: "text-blue-600" },
                { href: "/admin/appointments", label: "Quan ly lich hen", icon: Calendar, color: "text-teal-600" },
                { href: "/admin/audit-logs", label: "Xem nhat ky he thong", icon: ShieldCheck, color: "text-purple-600" },
                { href: "/admin/messages", label: "Ho tro chat", icon: Activity, color: "text-orange-600" },
              ].map(item => (
                <Link key={item.href} href={item.href}>
                  <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer">
                    <item.icon className={`w-4 h-4 ${item.color}`} />
                    <span className="text-sm text-gray-700">{item.label}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
