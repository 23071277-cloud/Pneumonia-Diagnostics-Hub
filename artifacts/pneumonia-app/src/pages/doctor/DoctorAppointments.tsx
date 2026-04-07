import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useListAppointments, useUpdateAppointment } from "@workspace/api-client-react";
import { Calendar, CheckCircle, Clock, XCircle } from "lucide-react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { getListAppointmentsQueryKey } from "@workspace/api-client-react";

const statusConfig: Record<string, { label: string; color: string }> = {
  pending: { label: "Cho xac nhan", color: "text-yellow-700 bg-yellow-50" },
  confirmed: { label: "Da xac nhan", color: "text-blue-700 bg-blue-50" },
  completed: { label: "Hoan thanh", color: "text-green-700 bg-green-50" },
  cancelled: { label: "Da huy", color: "text-red-700 bg-red-50" },
};

const typeLabel: Record<string, string> = { xray: "Chup X-quang", consultation: "Tu van", follow_up: "Tai kham" };

export default function DoctorAppointments() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState("all");
  const { data, isLoading } = useListAppointments(filter !== "all" ? { status: filter as any } : {});

  const updateMutation = useUpdateAppointment({
    mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getListAppointmentsQueryKey() }) }
  });

  return (
    <AppLayout allowedRoles={["doctor"]}>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Lich hen benh nhan</h1>
          <p className="text-sm text-gray-500">Xac nhan va quan ly lich hen</p>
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
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Benh nhan</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Loai kham</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Thoi gian</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Thanh toan</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Trang thai</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Hanh dong</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {(data?.appointments?.length ?? 0) === 0 ? (
                  <tr><td colSpan={6} className="py-12 text-center text-gray-400">Khong co lich hen</td></tr>
                ) : data?.appointments?.map(a => {
                  const cfg = statusConfig[a.status] ?? statusConfig.pending;
                  return (
                    <tr key={a.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-xs font-bold flex-shrink-0">
                            {a.patientName?.charAt(0) ?? "B"}
                          </div>
                          <span className="text-sm font-medium text-gray-900">{a.patientName}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-600">{typeLabel[a.type] ?? a.type}</td>
                      <td className="px-5 py-4 text-sm text-gray-600">{format(new Date(a.appointmentDate), "dd/MM/yyyy HH:mm")}</td>
                      <td className="px-5 py-4">
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${a.paymentStatus === "paid" ? "bg-green-50 text-green-700" : "bg-orange-50 text-orange-700"}`}>
                          {a.paymentStatus === "paid" ? "Da thanh toan" : "Chua TT"}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${cfg.color}`}>{cfg.label}</span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex gap-2">
                          {a.status === "pending" && (
                            <button onClick={() => updateMutation.mutate({ id: a.id, data: { status: "confirmed" } })}
                              disabled={updateMutation.isPending}
                              className="text-xs px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-60">
                              Xac nhan
                            </button>
                          )}
                          {a.status === "confirmed" && (
                            <button onClick={() => updateMutation.mutate({ id: a.id, data: { status: "completed" } })}
                              disabled={updateMutation.isPending}
                              className="text-xs px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-60">
                              Hoan thanh
                            </button>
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
