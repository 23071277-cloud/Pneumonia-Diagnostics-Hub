import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useListAppointments, useUpdateAppointment, useCancelAppointment } from "@workspace/api-client-react";
import { Calendar } from "lucide-react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { getListAppointmentsQueryKey } from "@workspace/api-client-react";

const statusConfig: Record<string, { label: string; color: string }> = {
  pending: { label: "Cho xac nhan", color: "text-yellow-700 bg-yellow-50" },
  confirmed: { label: "Da xac nhan", color: "text-blue-700 bg-blue-50" },
  completed: { label: "Hoan thanh", color: "text-green-700 bg-green-50" },
  cancelled: { label: "Da huy", color: "text-red-700 bg-red-50" },
  rescheduled: { label: "Doi lich", color: "text-purple-700 bg-purple-50" },
};

const typeLabel: Record<string, string> = { xray: "X-quang", consultation: "Tu van", follow_up: "Tai kham" };

export default function AdminAppointments() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState("all");
  const { data, isLoading } = useListAppointments(filter !== "all" ? { status: filter as any } : {});

  const confirmMutation = useUpdateAppointment({
    mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getListAppointmentsQueryKey() }) }
  });
  const cancelMutation = useCancelAppointment({
    mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getListAppointmentsQueryKey() }) }
  });

  return (
    <AppLayout allowedRoles={["admin"]}>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quan ly lich hen</h1>
          <p className="text-sm text-gray-500">Tat ca lich hen trong he thong</p>
        </div>

        <div className="flex gap-2 flex-wrap">
          {["all", "pending", "confirmed", "completed", "cancelled"].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${filter === f ? "bg-blue-600 text-white" : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
              {f === "all" ? "Tat ca" : statusConfig[f]?.label ?? f}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Dang tai...</div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">ID</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Benh nhan</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Bac si</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Loai</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Ngay hen</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Thanh toan</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Trang thai</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Hanh dong</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {(data?.appointments?.length ?? 0) === 0 ? (
                  <tr><td colSpan={8} className="py-12 text-center text-gray-400">
                    <Calendar className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    Khong co lich hen
                  </td></tr>
                ) : data?.appointments?.map(a => {
                  const cfg = statusConfig[a.status] ?? statusConfig.pending;
                  return (
                    <tr key={a.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-3 text-sm text-gray-500">#{a.id}</td>
                      <td className="px-5 py-3 text-sm font-medium text-gray-900">{a.patientName}</td>
                      <td className="px-5 py-3 text-sm text-gray-600">{a.doctorName ?? "—"}</td>
                      <td className="px-5 py-3 text-sm text-gray-600">{typeLabel[a.type] ?? a.type}</td>
                      <td className="px-5 py-3 text-sm text-gray-600">{format(new Date(a.appointmentDate), "dd/MM/yyyy HH:mm")}</td>
                      <td className="px-5 py-3">
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${a.paymentStatus === "paid" ? "bg-green-50 text-green-700" : "bg-orange-50 text-orange-700"}`}>
                          {a.paymentStatus === "paid" ? "Da TT" : "Chua TT"}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${cfg.color}`}>{cfg.label}</span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex gap-1.5">
                          {a.status === "pending" && (
                            <button onClick={() => confirmMutation.mutate({ id: a.id, data: { status: "confirmed" } })} disabled={confirmMutation.isPending}
                              className="text-xs px-2.5 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60">Xac nhan</button>
                          )}
                          {(a.status === "pending" || a.status === "confirmed") && (
                            <button onClick={() => cancelMutation.mutate({ id: a.id })} disabled={cancelMutation.isPending}
                              className="text-xs px-2.5 py-1 border border-red-200 text-red-600 rounded-lg hover:bg-red-50 disabled:opacity-60">Huy</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
