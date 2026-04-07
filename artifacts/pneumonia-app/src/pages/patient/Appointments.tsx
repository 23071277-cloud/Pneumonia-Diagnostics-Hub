import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useListAppointments, useUpdateAppointment, useCancelAppointment } from "@workspace/api-client-react";
import { Calendar, Plus, Clock, CheckCircle, XCircle, AlertCircle, RefreshCw } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { getListAppointmentsQueryKey } from "@workspace/api-client-react";

const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
  pending: { label: "Cho xac nhan", color: "text-yellow-700 bg-yellow-50 border-yellow-200", icon: Clock },
  confirmed: { label: "Da xac nhan", color: "text-blue-700 bg-blue-50 border-blue-200", icon: CheckCircle },
  completed: { label: "Hoan thanh", color: "text-green-700 bg-green-50 border-green-200", icon: CheckCircle },
  cancelled: { label: "Da huy", color: "text-red-700 bg-red-50 border-red-200", icon: XCircle },
  rescheduled: { label: "Doi lich", color: "text-purple-700 bg-purple-50 border-purple-200", icon: RefreshCw },
};

const typeLabel: Record<string, string> = {
  xray: "Chup X-quang",
  consultation: "Tu van",
  follow_up: "Tai kham",
};

export default function PatientAppointments() {
  const [filter, setFilter] = useState<string>("all");
  const qc = useQueryClient();
  const { data, isLoading } = useListAppointments(filter !== "all" ? { status: filter as any } : {});
  const cancelMutation = useCancelAppointment({ mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getListAppointmentsQueryKey() }) } });

  const handleCancel = async (id: number) => {
    if (confirm("Ban co chac muon huy lich hen nay?")) {
      await cancelMutation.mutateAsync({ id });
    }
  };

  return (
    <AppLayout allowedRoles={["patient"]}>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Lich hen cua toi</h1>
            <p className="text-sm text-gray-500">Quan ly tat ca lich hen kham benh</p>
          </div>
          <Link href="/patient/appointments/new">
            <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
              <Plus className="w-4 h-4" />
              Dat lich moi
            </button>
          </Link>
        </div>

        {/* Filters */}
        <div className="flex gap-2 flex-wrap">
          {["all", "pending", "confirmed", "completed", "cancelled"].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${filter === f ? "bg-blue-600 text-white" : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"}`}
            >
              {f === "all" ? "Tat ca" : statusConfig[f]?.label ?? f}
            </button>
          ))}
        </div>

        {/* List */}
        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Dang tai...</div>
        ) : (data?.appointments?.length ?? 0) === 0 ? (
          <div className="text-center py-12">
            <Calendar className="w-12 h-12 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500">Khong co lich hen nao</p>
            <Link href="/patient/appointments/new" className="text-blue-600 text-sm hover:underline mt-2 block">Dat lich kham ngay</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {data?.appointments?.map(a => {
              const cfg = statusConfig[a.status] ?? statusConfig.pending;
              const Icon = cfg.icon;
              return (
                <div key={a.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center flex-shrink-0">
                        <Calendar className="w-6 h-6 text-blue-600" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-gray-900">{typeLabel[a.type] ?? a.type}</h3>
                          <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border font-medium ${cfg.color}`}>
                            <Icon className="w-3 h-3" />
                            {cfg.label}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600">{format(new Date(a.appointmentDate), "EEEE, dd/MM/yyyy 'luc' HH:mm")}</p>
                        {a.doctorName && <p className="text-sm text-gray-500">Bac si: {a.doctorName}</p>}
                        {a.notes && <p className="text-sm text-gray-400 mt-1">{a.notes}</p>}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${a.paymentStatus === "paid" ? "bg-green-50 text-green-700" : "bg-orange-50 text-orange-700"}`}>
                        {a.paymentStatus === "paid" ? "Da thanh toan" : "Chua thanh toan"}
                      </span>
                      {(a.status === "pending" || a.status === "confirmed") && (
                        <div className="flex gap-2">
                          {a.paymentStatus !== "paid" && (
                            <Link href="/patient/payments">
                              <button className="text-xs px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">Thanh toan</button>
                            </Link>
                          )}
                          <button
                            onClick={() => handleCancel(a.id)}
                            className="text-xs px-3 py-1.5 border border-red-200 text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                          >
                            Huy lich
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
