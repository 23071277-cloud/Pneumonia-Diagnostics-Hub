import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/lib/auth-context";
import { useListAppointments, useListXrayResults } from "@workspace/api-client-react";
import { Users, Calendar, Activity, Clock, CheckCircle, AlertCircle, Stethoscope } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";

function StatCard({ title, value, icon: Icon, color, bg }: any) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${bg}`}>
        <Icon className={`w-6 h-6 ${color}`} />
      </div>
      <div>
        <p className="text-sm text-gray-500">{title}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
      </div>
    </div>
  );
}

export default function DoctorDashboard() {
  const { user } = useAuth();
  const { data: appts } = useListAppointments({});
  const { data: xrays } = useListXrayResults({});

  const todayAppts = appts?.appointments?.filter(a => {
    const d = new Date(a.appointmentDate);
    const today = new Date();
    return d.toDateString() === today.toDateString();
  }) ?? [];

  const pendingAppts = appts?.appointments?.filter(a => a.status === "pending") ?? [];
  const completedAppts = appts?.appointments?.filter(a => a.status === "completed") ?? [];

  const recentXrays = xrays?.results?.slice(0, 5) ?? [];

  const predictionLabel = (p: string) => {
    const m: Record<string, string> = { normal: "Binh thuong", pneumonia_bacterial: "VP vi khuan", pneumonia_viral: "VP virus", uncertain: "Can xem xet" };
    return m[p] ?? p;
  };

  return (
    <AppLayout allowedRoles={["doctor"]}>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Xin chao, {user?.fullName}</h1>
          <p className="text-gray-500 text-sm mt-1">Tong quan hoat dong kham chua benh hom nay</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Lich hen hom nay" value={todayAppts.length} icon={Calendar} color="text-blue-600" bg="bg-blue-50" />
          <StatCard title="Cho xac nhan" value={pendingAppts.length} icon={Clock} color="text-yellow-600" bg="bg-yellow-50" />
          <StatCard title="Da hoan thanh" value={completedAppts.length} icon={CheckCircle} color="text-green-600" bg="bg-green-50" />
          <StatCard title="X-quang da phan tich" value={xrays?.results?.length ?? 0} icon={Activity} color="text-teal-600" bg="bg-teal-50" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Today's Appointments */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">Lich hen hom nay</h2>
              <Link href="/doctor/appointments" className="text-sm text-blue-600 hover:underline">Xem tat ca</Link>
            </div>
            <div className="divide-y divide-gray-50">
              {todayAppts.length === 0 ? (
                <div className="p-8 text-center text-gray-400">
                  <Calendar className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p>Khong co lich hen hom nay</p>
                </div>
              ) : todayAppts.slice(0, 5).map(a => (
                <div key={a.id} className="p-4 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0 text-blue-700 font-bold text-sm">
                    {a.patientName?.charAt(0) ?? "B"}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm text-gray-900">{a.patientName}</p>
                    <p className="text-xs text-gray-500">{format(new Date(a.appointmentDate), "HH:mm")} — {a.type === "xray" ? "X-quang" : a.type === "consultation" ? "Tu van" : "Tai kham"}</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full ${a.status === "confirmed" ? "bg-blue-50 text-blue-700" : a.status === "pending" ? "bg-yellow-50 text-yellow-700" : "bg-green-50 text-green-700"}`}>
                    {a.status === "confirmed" ? "Da xac nhan" : a.status === "pending" ? "Cho xu ly" : "Hoan thanh"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent X-ray Results */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">Ket qua X-quang gan day</h2>
              <Link href="/doctor/xray-analysis" className="text-sm text-blue-600 hover:underline">Xem tat ca</Link>
            </div>
            <div className="divide-y divide-gray-50">
              {recentXrays.length === 0 ? (
                <div className="p-8 text-center text-gray-400">
                  <Activity className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p>Chua co ket qua X-quang</p>
                </div>
              ) : recentXrays.map(r => (
                <div key={r.id} className="p-4 flex items-center gap-3">
                  <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${r.prediction === "normal" ? "bg-green-500" : r.prediction === "uncertain" ? "bg-yellow-500" : "bg-red-500"}`} />
                  <div className="flex-1">
                    <p className="font-medium text-sm text-gray-900">{r.patientName}</p>
                    <p className="text-xs text-gray-500">{predictionLabel(r.prediction)} · {Math.round((r.confidenceScore ?? 0) * 100)}% tin cay</p>
                  </div>
                  <p className="text-xs text-gray-400">{format(new Date(r.createdAt), "dd/MM")}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Thao tac nhanh</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { href: "/doctor/xray-analysis", label: "Phan tich X-quang AI", icon: Stethoscope, color: "bg-teal-50 text-teal-700 hover:bg-teal-100" },
              { href: "/doctor/patients", label: "Danh sach benh nhan", icon: Users, color: "bg-blue-50 text-blue-700 hover:bg-blue-100" },
              { href: "/doctor/medical-records", label: "Ho so benh an", icon: Activity, color: "bg-purple-50 text-purple-700 hover:bg-purple-100" },
              { href: "/doctor/messages", label: "Tu van truc tuyen", icon: AlertCircle, color: "bg-green-50 text-green-700 hover:bg-green-100" },
            ].map(item => (
              <Link key={item.href} href={item.href}>
                <div className={`flex flex-col items-center gap-2 p-4 rounded-xl transition-colors cursor-pointer ${item.color}`}>
                  <item.icon className="w-6 h-6" />
                  <span className="text-sm font-medium text-center">{item.label}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
