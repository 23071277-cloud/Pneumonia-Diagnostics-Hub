import { useState, useRef } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAnalyzeXray, useListXrayResults, useUpdateMedicalRecord, useListPatients } from "@workspace/api-client-react";
import { Upload, Activity, CheckCircle, AlertTriangle, HelpCircle, Loader2, Save } from "lucide-react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { getListXrayResultsQueryKey } from "@workspace/api-client-react";

const predictionDisplay: Record<string, { label: string; color: string; bg: string; icon: any }> = {
  normal: { label: "Binh thuong", color: "text-green-700", bg: "bg-green-50 border-green-200", icon: CheckCircle },
  pneumonia_bacterial: { label: "Viem phoi vi khuan", color: "text-red-700", bg: "bg-red-50 border-red-200", icon: AlertTriangle },
  pneumonia_viral: { label: "Viem phoi virus", color: "text-orange-700", bg: "bg-orange-50 border-orange-200", icon: AlertTriangle },
  uncertain: { label: "Can xem xet them", color: "text-yellow-700", bg: "bg-yellow-50 border-yellow-200", icon: HelpCircle },
};

export default function DoctorXrayAnalysis() {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [notes, setNotes] = useState("");
  const [notesSaving, setNotesSaving] = useState(false);

  const { data: patients } = useListPatients({});
  const { data: historyData } = useListXrayResults({});
  const uploadMutation = useAnalyzeXray({
    mutation: {
      onSuccess: (r) => {
        setResult(r);
        qc.invalidateQueries({ queryKey: getListXrayResultsQueryKey() });
      }
    }
  });
  const updateMutation = useUpdateMedicalRecord({
    mutation: { onSuccess: () => { setNotesSaving(false); qc.invalidateQueries({ queryKey: getListXrayResultsQueryKey() }); } }
  });

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(",")[1];
      setPreview(reader.result as string);
      if (!selectedPatientId) { alert("Vui long chon benh nhan truoc"); return; }
      uploadMutation.mutate({ data: { patientId: parseInt(selectedPatientId), imageBase64: base64 } });
    };
    reader.readAsDataURL(file);
  };

  const saveNotes = async () => {
    if (!result?.id) return;
    setNotesSaving(true);
    try {
      const { apiCall } = await import("@/lib/api");
      await apiCall(`/xray/${result.id}`, { method: "PATCH", body: JSON.stringify({ doctorNotes: notes }) });
      qc.invalidateQueries({ queryKey: getListXrayResultsQueryKey() });
    } catch {}
    setNotesSaving(false);
  };

  return (
    <AppLayout allowedRoles={["doctor"]}>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Phan tich X-quang AI</h1>
          <p className="text-sm text-gray-500">Tai len hinh anh X-quang va nhan ket qua phan tich tu dong</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Upload Panel */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 space-y-4">
              <h2 className="font-semibold text-gray-900">Tai len X-quang</h2>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Chon benh nhan</label>
                <select value={selectedPatientId} onChange={e => setSelectedPatientId(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">-- Chon benh nhan --</option>
                  {patients?.patients?.map(p => (
                    <option key={p.id} value={p.id}>{p.fullName}</option>
                  ))}
                </select>
              </div>

              {/* Drop zone */}
              <div
                onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-all"
              >
                <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
                {preview ? (
                  <img src={preview} alt="X-quang" className="max-h-48 mx-auto rounded-lg object-contain" />
                ) : (
                  <>
                    <Upload className="w-10 h-10 mx-auto text-gray-300 mb-3" />
                    <p className="text-sm text-gray-500">Nhan de tai len hinh X-quang</p>
                    <p className="text-xs text-gray-400 mt-1">PNG, JPG, JPEG · Toi da 50MB</p>
                  </>
                )}
              </div>

              {uploadMutation.isPending && (
                <div className="flex items-center justify-center gap-3 p-4 bg-blue-50 rounded-lg">
                  <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                  <span className="text-sm text-blue-700 font-medium">AI dang phan tich hinh anh...</span>
                </div>
              )}
            </div>

            {/* Result */}
            {result && (
              <div className={`bg-white rounded-xl border shadow-sm overflow-hidden ${predictionDisplay[result.prediction]?.bg ?? "bg-gray-50 border-gray-200"}`}>
                <div className={`p-4 border-b flex items-center gap-3 ${predictionDisplay[result.prediction]?.bg ?? ""}`}>
                  {(() => { const cfg = predictionDisplay[result.prediction]; if (!cfg) return null; const Icon = cfg.icon; return <><Icon className={`w-5 h-5 ${cfg.color}`} /><span className={`font-semibold ${cfg.color}`}>{cfg.label}</span></>; })()}
                  <span className="ml-auto text-sm font-bold text-gray-700 bg-white px-3 py-1 rounded-full border">
                    {Math.round((result.confidenceScore ?? 0) * 100)}% tin cay
                  </span>
                </div>
                <div className="bg-white p-5 space-y-3">
                  {result.findings && (
                    <div><p className="text-xs font-semibold text-gray-500 uppercase mb-1">Phat hien</p>
                      <p className="text-sm text-gray-700">{result.findings}</p></div>
                  )}
                  {result.recommendation && (
                    <div className="bg-blue-50 rounded-lg p-3">
                      <p className="text-xs font-semibold text-blue-700 uppercase mb-1">Khuyen nghi AI</p>
                      <p className="text-sm text-blue-700">{result.recommendation}</p>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase mb-2">Nhan xet bac si</label>
                    <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Them nhan xet chuyen mon..." />
                    <button onClick={saveNotes} disabled={notesSaving}
                      className="mt-2 flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-60">
                      <Save className="w-4 h-4" />
                      {notesSaving ? "Dang luu..." : "Luu nhan xet"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* History */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
            <div className="p-5 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">Lich su phan tich ({historyData?.results?.length ?? 0})</h2>
            </div>
            <div className="divide-y divide-gray-50 overflow-y-auto max-h-[600px]">
              {(historyData?.results?.length ?? 0) === 0 ? (
                <div className="p-8 text-center text-gray-400">
                  <Activity className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p>Chua co ket qua X-quang</p>
                </div>
              ) : historyData?.results?.map(r => {
                const cfg = predictionDisplay[r.prediction] ?? { color: "text-gray-700", bg: "", icon: HelpCircle, label: r.prediction };
                const Icon = cfg.icon;
                return (
                  <div key={r.id} className="p-4 flex items-start gap-3">
                    <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${cfg.color}`} />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-gray-900">{r.patientName}</p>
                      <p className={`text-xs font-medium ${cfg.color}`}>{cfg.label} · {Math.round((r.confidenceScore ?? 0) * 100)}%</p>
                      {r.findings && <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{r.findings}</p>}
                    </div>
                    <p className="text-xs text-gray-400 flex-shrink-0">{format(new Date(r.createdAt), "dd/MM")}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
