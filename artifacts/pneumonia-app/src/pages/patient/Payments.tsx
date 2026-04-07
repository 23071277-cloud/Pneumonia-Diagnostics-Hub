import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useListPayments, useListAppointments, useCreatePayment, useConfirmPayment } from "@workspace/api-client-react";
import { CreditCard, CheckCircle, Clock, XCircle } from "lucide-react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { getListPaymentsQueryKey, getListAppointmentsQueryKey } from "@workspace/api-client-react";

const APPOINTMENT_FEES: Record<string, number> = { xray: 300000, consultation: 200000, follow_up: 150000 };

const statusCfg: Record<string, { label: string; color: string; icon: any }> = {
  pending: { label: "Cho xu ly", color: "text-yellow-700 bg-yellow-50", icon: Clock },
  completed: { label: "Thanh cong", color: "text-green-700 bg-green-50", icon: CheckCircle },
  failed: { label: "That bai", color: "text-red-700 bg-red-50", icon: XCircle },
  refunded: { label: "Hoan tien", color: "text-blue-700 bg-blue-50", icon: CreditCard },
};

export default function PatientPayments() {
  const qc = useQueryClient();
  const { data: payments } = useListPayments({});
  const { data: appts } = useListAppointments({ status: "confirmed" });
  const [payingApptId, setPayingApptId] = useState<number | null>(null);
  const [method, setMethod] = useState("e_wallet");

  const createPayment = useCreatePayment({
    mutation: {
      onSuccess: (p) => {
        confirmPayment.mutate({ id: p.id });
        qc.invalidateQueries({ queryKey: getListPaymentsQueryKey() });
        qc.invalidateQueries({ queryKey: getListAppointmentsQueryKey() });
        setPayingApptId(null);
      }
    }
  });

  const confirmPayment = useConfirmPayment({
    mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getListPaymentsQueryKey() }) }
  });

  const unpaidAppts = appts?.appointments?.filter(a => a.paymentStatus === "unpaid") ?? [];

  const handlePay = (apptId: number, amount: number) => {
    createPayment.mutate({ data: { appointmentId: apptId, amount, method: method as any } });
  };

  return (
    <AppLayout allowedRoles={["patient"]}>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Thanh toan</h1>
          <p className="text-sm text-gray-500">Quan ly lich su va thanh toan truc tuyen</p>
        </div>

        {/* Unpaid Appointments */}
        {unpaidAppts.length > 0 && (
          <div className="bg-orange-50 border border-orange-200 rounded-xl p-5">
            <h2 className="font-semibold text-orange-900 mb-4">Lich hen chua thanh toan ({unpaidAppts.length})</h2>
            <div className="space-y-3">
              {unpaidAppts.map(a => (
                <div key={a.id} className="bg-white rounded-lg p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium text-gray-900">
                      {a.type === "xray" ? "Chup X-quang" : a.type === "consultation" ? "Tu van" : "Tai kham"}
                    </p>
                    <p className="text-sm text-gray-500">{format(new Date(a.appointmentDate), "dd/MM/yyyy HH:mm")}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-orange-700">{(APPOINTMENT_FEES[a.type] ?? 200000).toLocaleString("vi")} VND</span>
                    {payingApptId === a.id ? (
                      <div className="flex gap-2 items-center">
                        <select value={method} onChange={e => setMethod(e.target.value)}
                          className="text-sm border border-gray-300 rounded-lg px-2 py-1.5 focus:outline-none">
                          <option value="e_wallet">Vi dien tu</option>
                          <option value="bank_transfer">Chuyen khoan</option>
                          <option value="credit_card">The tin dung</option>
                        </select>
                        <button onClick={() => handlePay(a.id, APPOINTMENT_FEES[a.type] ?? 200000)}
                          disabled={createPayment.isPending}
                          className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors disabled:opacity-60">
                          Xac nhan
                        </button>
                        <button onClick={() => setPayingApptId(null)} className="px-3 py-1.5 border border-gray-300 text-sm rounded-lg hover:bg-gray-50">Huy</button>
                      </div>
                    ) : (
                      <button onClick={() => setPayingApptId(a.id)}
                        className="px-4 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors">
                        Thanh toan
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Payment History */}
        <div>
          <h2 className="font-semibold text-gray-900 mb-4">Lich su thanh toan</h2>
          {(payments?.payments?.length ?? 0) === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl border border-gray-100">
              <CreditCard className="w-12 h-12 mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500">Chua co giao dich nao</p>
            </div>
          ) : (
            <div className="space-y-3">
              {payments?.payments?.map(p => {
                const cfg = statusCfg[p.status] ?? statusCfg.pending;
                const Icon = cfg.icon;
                return (
                  <div key={p.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                        <CreditCard className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">Thanh toan lich hen #{p.appointmentId}</p>
                        <p className="text-xs text-gray-500">{format(new Date(p.createdAt), "dd/MM/yyyy HH:mm")}</p>
                        {p.transactionId && <p className="text-xs text-gray-400">Ma GD: {p.transactionId}</p>}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-gray-900">{p.amount?.toLocaleString("vi")} {p.currency}</p>
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${cfg.color}`}>
                        <Icon className="w-3 h-3 inline mr-1" />{cfg.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
