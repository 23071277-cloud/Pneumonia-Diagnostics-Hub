import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/lib/auth-context";
import { useListAppointments, useListXrayResults, useListPrescriptions } from "@workspace/api-client-react";
import { Calendar, FileText, Clock, CheckCircle, AlertCircle, PlusCircle, MessageSquare, CreditCard } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";

function StatCard({ title, value, icon: Icon, color }: { title: string; value: string | number; icon: any; color: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
        </div>
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

export default function PatientDashboard() {
  const { user } = useAuth();
  const { data: appts } = useListAppointments({ status: undefined });
  const { data: xrays } = useListXrayResults({});
  const { data: prescriptions } = useListPrescriptions({});

  const upcoming = appts?.appointments?.filter(a => new Date(a.appointmentDate) > new Date() && a.status !== "cancelled") ?? [];
  const pending = appts?.appointments?.filter(a => a.status === "pending") ?? [];

  const statusColor = (s: string) => {
    const m: Record<string, string> = { pending: "text-yellow-600 bg-yellow-50", confirmed: "text-blue-600 bg-blue-50", completed: "text-green-600 bg-green-50", cancelled: "text-red-600 bg-red-50", rescheduled: "text-purple-600 bg-purple-50" };
    return m[s] ?? "text-gray-600 bg-gray-50";
  };
  const statusLabel = (s: string) => {
    const m: Record<string, string> = { pending: "Cho xac nhan", confirmed: "Da xac nhan", completed: "Hoan thanh", cancelled: "Da huy", rescheduled: "Doi lich" };
    return m[s] ?? s;
  };

  return (
    <AppLayout allowedRoles={["patient"]}>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Xin chao, {user?.fullName}</h1>
            <p className="text-gray-500 text-sm mt-1">Quan ly lich hen va ket qua xet nghiem cua ban</p>
          </div>
          <Link href="/patient/appointments/new">
            <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
              <PlusCircle className="w-4 h-4" />
              Dat lich kham
            </button>
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Lich hen sap toi" value={upcoming.length} icon={Calendar} color="bg-blue-100 text-blue-600" />
          <StatCard title="Cho xac nhan" value={pending.length} icon={Clock} color="bg-yellow-100 text-yellow-600" />
          <StatCard title="Ket qua X-quang" value={xrays?.results?.length ?? 0} icon={FileText} color="bg-teal-100 text-teal-600" />
          <StatCard title="Don thuoc" value={prescriptions?.prescriptions?.length ?? 0} icon={CheckCircle} color="bg-green-100 text-green-600" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Upcoming Appointments */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">Lich hen sap toi</h2>
              <Link href="/patient/appointments" className="text-sm text-blue-600 hover:underline">Xem tat ca</Link>
            </div>
            <div className="divide-y divide-gray-50">
              {upcoming.length === 0 ? (
                <div className="p-8 text-center text-gray-400">
                  <Calendar className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p>Khong co lich hen sap toi</p>
                  <Link href="/patient/appointments/new" className="text-blue-600 text-sm hover:underline mt-1 block">Dat lich ngay</Link>
                </div>
              ) : upcoming.slice(0, 4).map(a => (
                <div key={a.id} className="p-4 flex items-center gap-4">
                  <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 text-sm">
                      {a.type === "xray" ? "Chup X-quang" : a.type === "consultation" ? "Tu van" : "Tai kham"}
                    </p>
                    <p className="text-gray-500 text-xs">{format(new Date(a.appointmentDate), "dd/MM/yyyy HH:mm")}</p>
                    {a.doctorName && <p className="text-gray-400 text-xs">{a.doctorName}</p>}
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusColor(a.status)}`}>
                    {statusLabel(a.status)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <h2 className="font-semibold text-gray-900 mb-4">Thao tac nhanh</h2>
              <div className="space-y-2">
                {[
                  { href: "/patient/appointments/new", icon: PlusCircle, label: "Dat lich kham moi", color: "text-blue-600" },
                  { href: "/patient/xray-results", icon: FileText, label: "Xem ket qua X-quang", color: "text-teal-600" },
                  { href: "/patient/messages", icon: MessageSquare, label: "Nhan tin bac si", color: "text-green-600" },
                  { href: "/patient/payments", icon: CreditCard, label: "Thanh toan", color: "text-purple-600" },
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

            {/* Latest X-ray */}
            {xrays?.results?.[0] && (
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                <h2 className="font-semibold text-gray-900 mb-3">Ket qua X-quang moi nhat</h2>
                <div className={`p-3 rounded-lg ${xrays.results[0].prediction === "normal" ? "bg-green-50" : "bg-red-50"}`}>
                  <div className="flex items-center gap-2 mb-1">
                    {xrays.results[0].prediction === "normal"
                      ? <CheckCircle className="w-4 h-4 text-green-600" />
                      : <AlertCircle className="w-4 h-4 text-red-600" />}
                    <span className={`text-sm font-semibold ${xrays.results[0].prediction === "normal" ? "text-green-700" : "text-red-700"}`}>
                      {xrays.results[0].prediction === "normal" ? "Binh thuong" :
                        xrays.results[0].prediction === "pneumonia_bacterial" ? "Viem phoi vi khuan" :
                        xrays.results[0].prediction === "pneumonia_viral" ? "Viem phoi virus" : "Can xem xet them"}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600">Do tin cay AI: {Math.round((xrays.results[0].confidenceScore ?? 0) * 100)}%</p>
                  <p className="text-xs text-gray-500 mt-1">{format(new Date(xrays.results[0].createdAt), "dd/MM/yyyy")}</p>
                </div>
                <Link href="/patient/xray-results" className="text-xs text-blue-600 hover:underline mt-2 block">Xem chi tiet</Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
