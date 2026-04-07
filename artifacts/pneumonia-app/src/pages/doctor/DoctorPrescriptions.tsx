import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useListPrescriptions, useCreatePrescription, useListPatients } from "@workspace/api-client-react";
import { PillIcon, Plus, X, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { getListPrescriptionsQueryKey } from "@workspace/api-client-react";

interface Medication { name: string; dosage: string; frequency: string; duration: string; notes: string; }

export default function DoctorPrescriptions() {
  const qc = useQueryClient();
  const { data, isLoading } = useListPrescriptions({});
  const { data: patients } = useListPatients({});
  const [showForm, setShowForm] = useState(false);
  const [patientId, setPatientId] = useState("");
  const [instructions, setInstructions] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [meds, setMeds] = useState<Medication[]>([{ name: "", dosage: "", frequency: "", duration: "", notes: "" }]);
  const [error, setError] = useState("");

  const createMutation = useCreatePrescription({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListPrescriptionsQueryKey() });
        setShowForm(false);
        setMeds([{ name: "", dosage: "", frequency: "", duration: "", notes: "" }]);
        setPatientId(""); setInstructions(""); setValidUntil("");
      },
      onError: (e: any) => setError(e.message)
    }
  });

  const addMed = () => setMeds(m => [...m, { name: "", dosage: "", frequency: "", duration: "", notes: "" }]);
  const removeMed = (i: number) => setMeds(m => m.filter((_, idx) => idx !== i));
  const updateMed = (i: number, field: keyof Medication, val: string) => setMeds(m => m.map((med, idx) => idx === i ? { ...med, [field]: val } : med));

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId) { setError("Vui long chon benh nhan"); return; }
    createMutation.mutate({ data: { patientId: parseInt(patientId), medications: meds, instructions, validUntil: validUntil || undefined } });
  };

  return (
    <AppLayout allowedRoles={["doctor"]}>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Ke don thuoc</h1>
            <p className="text-sm text-gray-500">Tao don thuoc cho benh nhan</p>
          </div>
          <button onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
            <Plus className="w-4 h-4" /> Ke don thuoc moi
          </button>
        </div>

        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 overflow-y-auto">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl p-6 space-y-5 my-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900">Ke don thuoc moi</h2>
                <button onClick={() => setShowForm(false)} className="p-1 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5" /></button>
              </div>
              {error && <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{error}</p>}
              <form onSubmit={handleCreate} className="space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Benh nhan <span className="text-red-500">*</span></label>
                    <select value={patientId} onChange={e => setPatientId(e.target.value)}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" required>
                      <option value="">-- Chon benh nhan --</option>
                      {patients?.patients?.map(p => <option key={p.id} value={p.id}>{p.fullName}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Hieu luc den ngay</label>
                    <input type="date" value={validUntil} onChange={e => setValidUntil(e.target.value)}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-sm font-semibold text-gray-900">Danh sach thuoc</label>
                    <button type="button" onClick={addMed} className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                      <Plus className="w-3 h-3" /> Them thuoc
                    </button>
                  </div>
                  <div className="space-y-3">
                    {meds.map((med, i) => (
                      <div key={i} className="p-3 bg-gray-50 rounded-lg border border-gray-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-gray-600">Thuoc {i + 1}</span>
                          {meds.length > 1 && (
                            <button type="button" onClick={() => removeMed(i)} className="text-red-400 hover:text-red-600">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <input type="text" value={med.name} onChange={e => updateMed(i, "name", e.target.value)}
                          placeholder="Ten thuoc *" required
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                        <div className="grid grid-cols-3 gap-2">
                          <input type="text" value={med.dosage} onChange={e => updateMed(i, "dosage", e.target.value)}
                            placeholder="Lieu dung" className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                          <input type="text" value={med.frequency} onChange={e => updateMed(i, "frequency", e.target.value)}
                            placeholder="Tan suat" className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                          <input type="text" value={med.duration} onChange={e => updateMed(i, "duration", e.target.value)}
                            placeholder="Thoi gian" className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                        </div>
                        <input type="text" value={med.notes} onChange={e => updateMed(i, "notes", e.target.value)}
                          placeholder="Ghi chu (uong truoc/sau an...)" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Huong dan su dung</label>
                  <textarea value={instructions} onChange={e => setInstructions(e.target.value)} rows={2}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Huong dan them..." />
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setShowForm(false)}
                    className="flex-1 py-2.5 border border-gray-300 text-gray-700 rounded-lg text-sm hover:bg-gray-50">Huy</button>
                  <button type="submit" disabled={createMutation.isPending}
                    className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60">
                    {createMutation.isPending ? "Dang luu..." : "Ke don thuoc"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {isLoading ? <div className="text-center py-12 text-gray-400">Dang tai...</div>
          : (data?.prescriptions?.length ?? 0) === 0 ? (
            <div className="text-center py-16 bg-white rounded-xl border border-gray-100">
              <PillIcon className="w-12 h-12 mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500">Chua co don thuoc nao</p>
            </div>
          ) : (
            <div className="space-y-4">
              {data?.prescriptions?.map(p => (
                <div key={p.id} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                  <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-blue-50">
                    <div>
                      <p className="font-semibold text-gray-900">Don thuoc #{p.id} — {p.patientName}</p>
                      <p className="text-xs text-gray-500">{format(new Date(p.createdAt), "dd/MM/yyyy")}</p>
                    </div>
                    {p.validUntil && <span className="text-xs bg-white px-2.5 py-1 rounded-full border text-gray-600">HHL: {p.validUntil}</span>}
                  </div>
                  <div className="p-4 space-y-2">
                    {(p.medications as any[])?.map((m, i) => (
                      <div key={i} className="flex items-start gap-2 text-sm p-2 bg-gray-50 rounded-lg">
                        <span className="text-xs font-bold text-blue-600 mt-0.5 flex-shrink-0">{i + 1}.</span>
                        <div>
                          <span className="font-semibold text-gray-900">{m.name}</span>
                          <span className="text-gray-500 ml-2 text-xs">{m.dosage} · {m.frequency} · {m.duration}</span>
                        </div>
                      </div>
                    ))}
                    {p.instructions && <p className="text-sm text-gray-600 italic">{p.instructions}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
      </div>
    </AppLayout>
  );
}
