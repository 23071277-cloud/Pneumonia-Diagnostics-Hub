import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useCreateAppointment } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { ArrowLeft, Calendar } from "lucide-react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { getListAppointmentsQueryKey } from "@workspace/api-client-react";

const APPOINTMENT_FEES: Record<string, number> = {
  xray: 300000,
  consultation: 200000,
  follow_up: 150000,
};

export default function NewAppointment() {
  const [, navigate] = useLocation();
  const qc = useQueryClient();
  const [form, setForm] = useState({ appointmentDate: "", type: "xray" as const, notes: "" });
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const mutation = useCreateAppointment({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListAppointmentsQueryKey() });
        setSuccess(true);
        setTimeout(() => navigate("/patient/appointments"), 1500);
      },
      onError: (err: any) => setError(err.message || "That bai"),
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate({ data: { ...form, appointmentDate: new Date(form.appointmentDate).toISOString() } });
  };

  return (
    <AppLayout allowedRoles={["patient"]}>
      <div className="p-6 max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Link href="/patient/appointments">
            <button className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
              <ArrowLeft className="w-4 h-4 text-gray-600" />
            </button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dat lich kham moi</h1>
            <p className="text-sm text-gray-500">Chon loai kham va thoi gian phu hop</p>
          </div>
        </div>

        {success && (
          <div className="p-4 bg-green-50 border border-green-200 rounded-xl text-green-700 font-medium">
            Dat lich thanh cong! Dang chuyen trang...
          </div>
        )}
        {error && <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">{error}</div>}

        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-5">
          {/* Type Selection */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-3">Loai kham</label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { value: "xray", label: "Chup X-quang", desc: "Phan tich phoi voi AI", fee: 300000 },
                { value: "consultation", label: "Tu van", desc: "Gap truc tiep bac si", fee: 200000 },
                { value: "follow_up", label: "Tai kham", desc: "Theo doi dieu tri", fee: 150000 },
              ].map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm(f => ({ ...f, type: opt.value as any }))}
                  className={`p-4 rounded-xl border-2 text-left transition-all ${form.type === opt.value ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:border-gray-300"}`}
                >
                  <p className="font-semibold text-sm text-gray-900">{opt.label}</p>
                  <p className="text-xs text-gray-500 mt-1">{opt.desc}</p>
                  <p className="text-sm font-bold text-blue-600 mt-2">{opt.fee.toLocaleString("vi")} VND</p>
                </button>
              ))}
            </div>
          </div>

          {/* Date Time */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">Ngay va gio kham</label>
            <input
              type="datetime-local"
              value={form.appointmentDate}
              onChange={e => setForm(f => ({ ...f, appointmentDate: e.target.value }))}
              min={new Date().toISOString().slice(0, 16)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">Ghi chu (tuy chon)</label>
            <textarea
              value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              rows={3}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              placeholder="Trieu chung hien tai, yeu cau dac biet..."
            />
          </div>

          {/* Fee Summary */}
          <div className="bg-blue-50 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Phi kham:</span>
              <span className="font-bold text-blue-700">{APPOINTMENT_FEES[form.type]?.toLocaleString("vi")} VND</span>
            </div>
            <p className="text-xs text-gray-500 mt-1">Thanh toan sau khi xac nhan lich</p>
          </div>

          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-60"
          >
            {mutation.isPending ? "Dang xu ly..." : "Xac nhan dat lich"}
          </button>
        </form>
      </div>
    </AppLayout>
  );
}
