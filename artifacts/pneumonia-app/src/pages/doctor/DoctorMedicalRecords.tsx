import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useListMedicalRecords, useCreateMedicalRecord, useListPatients } from "@workspace/api-client-react";
import { FileText, Plus, X } from "lucide-react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { getListMedicalRecordsQueryKey } from "@workspace/api-client-react";

export default function DoctorMedicalRecords() {
  const qc = useQueryClient();
  const { data, isLoading } = useListMedicalRecords({});
  const { data: patients } = useListPatients({});
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ patientId: "", diagnosis: "", treatment: "", notes: "" });
  const [error, setError] = useState("");

  const createMutation = useCreateMedicalRecord({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListMedicalRecordsQueryKey() });
        setShowForm(false);
        setForm({ patientId: "", diagnosis: "", treatment: "", notes: "" });
      },
      onError: (e: any) => setError(e.message)
    }
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.patientId) { setError("Vui long chon benh nhan"); return; }
    createMutation.mutate({ data: { patientId: parseInt(form.patientId), diagnosis: form.diagnosis, treatment: form.treatment, notes: form.notes } });
  };

  return (
    <AppLayout allowedRoles={["doctor"]}>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Ho so benh an</h1>
            <p className="text-sm text-gray-500">Tao va quan ly ho so chan doan</p>
          </div>
          <button onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
            <Plus className="w-4 h-4" />
            Tao ho so moi
          </button>
        </div>

        {/* Create Form Modal */}
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900">Tao ho so benh an moi</h2>
                <button onClick={() => setShowForm(false)} className="p-1 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5" /></button>
              </div>
              {error && <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{error}</p>}
              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Benh nhan <span className="text-red-500">*</span></label>
                  <select value={form.patientId} onChange={e => setForm(f => ({ ...f, patientId: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" required>
                    <option value="">-- Chon benh nhan --</option>
                    {patients?.patients?.map(p => <option key={p.id} value={p.id}>{p.fullName}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Chan doan <span className="text-red-500">*</span></label>
                  <input type="text" value={form.diagnosis} onChange={e => setForm(f => ({ ...f, diagnosis: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Chan doan benh..." required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phuong phap dieu tri</label>
                  <textarea value={form.treatment} onChange={e => setForm(f => ({ ...f, treatment: e.target.value }))} rows={3}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Phac do dieu tri..." />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ghi chu them</label>
                  <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowForm(false)}
                    className="flex-1 py-2.5 border border-gray-300 text-gray-700 rounded-lg text-sm hover:bg-gray-50 transition-colors">Huy</button>
                  <button type="submit" disabled={createMutation.isPending}
                    className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-60">
                    {createMutation.isPending ? "Dang luu..." : "Tao ho so"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Dang tai...</div>
        ) : (data?.records?.length ?? 0) === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-100">
            <FileText className="w-12 h-12 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500">Chua co ho so benh an</p>
          </div>
        ) : (
          <div className="space-y-4">
            {data?.records?.map(r => (
              <div key={r.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center">
                      <FileText className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{r.patientName}</p>
                      <p className="text-xs text-gray-500">{format(new Date(r.createdAt), "dd/MM/yyyy HH:mm")}</p>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  {r.diagnosis && <div><p className="text-xs text-gray-500 font-semibold uppercase mb-0.5">Chan doan</p><p className="text-gray-800">{r.diagnosis}</p></div>}
                  {r.treatment && <div><p className="text-xs text-gray-500 font-semibold uppercase mb-0.5">Dieu tri</p><p className="text-gray-800">{r.treatment}</p></div>}
                  {r.notes && <div className="md:col-span-2 bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-500 font-semibold uppercase mb-0.5">Ghi chu</p><p className="text-gray-700">{r.notes}</p></div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
