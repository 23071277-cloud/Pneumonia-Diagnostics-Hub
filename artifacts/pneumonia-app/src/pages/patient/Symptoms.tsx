import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useSubmitSymptoms, useListSymptoms } from "@workspace/api-client-react";
import { ClipboardList, CheckCircle } from "lucide-react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { getListSymptomsQueryKey } from "@workspace/api-client-react";

const COMMON_SYMPTOMS = ["Ho khan", "Ho co dom", "Kho tho", "Dau nguc", "Sot cao", "Ot lanh", "Moi met", "Nhuc dau", "Buon non", "An mat khau vi", "Bao giam oxy mau"];

export default function PatientSymptoms() {
  const qc = useQueryClient();
  const { data } = useListSymptoms({});
  const [selected, setSelected] = useState<string[]>([]);
  const [severity, setSeverity] = useState<"mild" | "moderate" | "severe">("mild");
  const [duration, setDuration] = useState("");
  const [notes, setNotes] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const mutation = useSubmitSymptoms({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListSymptomsQueryKey() });
        setSelected([]);
        setNotes("");
        setDuration("");
        setSubmitted(true);
        setTimeout(() => setSubmitted(false), 3000);
      }
    }
  });

  const toggle = (s: string) => setSelected(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selected.length === 0) return;
    mutation.mutate({ data: { symptoms: selected, severity, duration, additionalNotes: notes } });
  };

  const severityConfig: Record<string, { label: string; color: string }> = {
    mild: { label: "Nhe - khong anh huong nhieu den sinh hoat", color: "bg-green-50 border-green-300 text-green-700" },
    moderate: { label: "Trung binh - anh huong mot phan", color: "bg-yellow-50 border-yellow-300 text-yellow-700" },
    severe: { label: "Nang - can gap bac si ngay", color: "bg-red-50 border-red-300 text-red-700" },
  };

  return (
    <AppLayout allowedRoles={["patient"]}>
      <div className="p-6 max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Khai bao trieu chung</h1>
          <p className="text-sm text-gray-500">Ghi lai trieu chung de bac si theo doi va tu van</p>
        </div>

        {submitted && (
          <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-xl text-green-700">
            <CheckCircle className="w-5 h-5" />
            <span className="font-medium">Da ghi nhan trieu chung thanh cong!</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-6">
          {/* Symptoms */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-3">Chon trieu chung <span className="text-red-500">*</span></label>
            <div className="flex flex-wrap gap-2">
              {COMMON_SYMPTOMS.map(s => (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggle(s)}
                  className={`px-3 py-1.5 rounded-full text-sm border transition-all ${selected.includes(s) ? "bg-blue-600 text-white border-blue-600" : "bg-white text-gray-700 border-gray-300 hover:border-blue-300"}`}
                >
                  {s}
                </button>
              ))}
            </div>
            {selected.length > 0 && <p className="text-xs text-blue-600 mt-2">Da chon: {selected.length} trieu chung</p>}
          </div>

          {/* Severity */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-3">Muc do nghiem trong</label>
            <div className="space-y-2">
              {(Object.entries(severityConfig) as [string, any][]).map(([val, cfg]) => (
                <label key={val} className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all ${severity === val ? cfg.color : "border-gray-200 hover:border-gray-300"}`}>
                  <input type="radio" name="severity" value={val} checked={severity === val} onChange={() => setSeverity(val as any)} className="accent-blue-600" />
                  <span className="text-sm font-medium capitalize">{val === "mild" ? "Nhe" : val === "moderate" ? "Trung binh" : "Nang"}</span>
                  <span className="text-xs text-gray-500">— {cfg.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Duration */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">Thoi gian xuat hien trieu chung</label>
            <input type="text" value={duration} onChange={e => setDuration(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Vi du: 3 ngay, 1 tuan..." />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">Ghi chu them</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              placeholder="Mo ta them ve trieu chung, hoan canh xuat hien..." />
          </div>

          <button type="submit" disabled={selected.length === 0 || mutation.isPending}
            className="w-full py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-60">
            {mutation.isPending ? "Dang gui..." : "Gui thong tin trieu chung"}
          </button>
        </form>

        {/* History */}
        {(data?.length ?? 0) > 0 && (
          <div>
            <h2 className="font-semibold text-gray-900 mb-3">Lich su khai bao</h2>
            <div className="space-y-3">
              {data?.map(s => (
                <div key={s.id} className="bg-white rounded-xl border border-gray-100 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${s.severity === "mild" ? "bg-green-50 text-green-700" : s.severity === "moderate" ? "bg-yellow-50 text-yellow-700" : "bg-red-50 text-red-700"}`}>
                      {s.severity === "mild" ? "Nhe" : s.severity === "moderate" ? "Trung binh" : "Nang"}
                    </span>
                    <span className="text-xs text-gray-400">{format(new Date(s.createdAt), "dd/MM/yyyy HH:mm")}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {s.symptoms.map(sym => (
                      <span key={sym} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{sym}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
