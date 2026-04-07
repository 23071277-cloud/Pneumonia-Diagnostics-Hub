import { AppLayout } from "@/components/layout/AppLayout";
import { useListXrayResults } from "@workspace/api-client-react";
import { CheckCircle, AlertTriangle, HelpCircle, Activity } from "lucide-react";
import { format } from "date-fns";

const predictionDisplay: Record<string, { label: string; color: string; bg: string; icon: any; patientLabel: string }> = {
  normal: { label: "Binh thuong", patientLabel: "Ket qua binh thuong", color: "text-green-700", bg: "bg-green-50 border-green-200", icon: CheckCircle },
  pneumonia_bacterial: { label: "Viem phoi vi khuan", patientLabel: "Phat hien viem phoi vi khuan", color: "text-red-700", bg: "bg-red-50 border-red-200", icon: AlertTriangle },
  pneumonia_viral: { label: "Viem phoi virus", patientLabel: "Phat hien viem phoi virus", color: "text-orange-700", bg: "bg-orange-50 border-orange-200", icon: AlertTriangle },
  uncertain: { label: "Can xem xet them", patientLabel: "Ket qua khong ro rang", color: "text-yellow-700", bg: "bg-yellow-50 border-yellow-200", icon: HelpCircle },
};

function ConfidenceBar({ score }: { score: number }) {
  const pct = Math.round(score * 100);
  const color = pct >= 85 ? "bg-green-500" : pct >= 65 ? "bg-yellow-500" : "bg-red-500";
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-gray-500">
        <span>Do tin cay AI</span>
        <span className="font-semibold">{pct}%</span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function PatientXrayResults() {
  const { data, isLoading } = useListXrayResults({});

  return (
    <AppLayout allowedRoles={["patient"]}>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Ket qua X-quang</h1>
          <p className="text-sm text-gray-500">Ket qua phan tich hinh anh X-quang phoi cua ban</p>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Dang tai...</div>
        ) : (data?.results?.length ?? 0) === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-100">
            <Activity className="w-12 h-12 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500">Chua co ket qua X-quang nao</p>
          </div>
        ) : (
          <div className="space-y-4">
            {data?.results?.map(r => {
              const cfg = predictionDisplay[r.prediction] ?? predictionDisplay.uncertain;
              const Icon = cfg.icon;
              return (
                <div key={r.id} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                  <div className={`p-4 border-b ${cfg.bg} flex items-center gap-3`}>
                    <Icon className={`w-5 h-5 ${cfg.color}`} />
                    <div>
                      <p className={`font-semibold ${cfg.color}`}>{cfg.patientLabel}</p>
                      <p className="text-xs text-gray-500">{format(new Date(r.createdAt), "dd/MM/yyyy HH:mm")}</p>
                    </div>
                    <span className="ml-auto text-xs font-bold text-gray-700 bg-white px-3 py-1 rounded-full border">
                      {Math.round((r.confidenceScore ?? 0) * 100)}% tin cay
                    </span>
                  </div>
                  <div className="p-5 space-y-4">
                    <ConfididenceBar score={r.confidenceScore ?? 0} />
                    {r.findings && (
                      <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Phat hien</p>
                        <p className="text-sm text-gray-700">{r.findings}</p>
                      </div>
                    )}
                    {r.recommendation && (
                      <div className="bg-blue-50 rounded-lg p-3">
                        <p className="text-xs font-semibold text-blue-700 uppercase mb-1">Khuyen nghi</p>
                        <p className="text-sm text-blue-700">{r.recommendation}</p>
                      </div>
                    )}
                    {r.doctorNotes && (
                      <div className="bg-gray-50 rounded-lg p-3">
                        <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Nhan xet cua bac si</p>
                        <p className="text-sm text-gray-700">{r.doctorNotes}</p>
                      </div>
                    )}
                    <p className="text-xs text-gray-400">Phan tich boi: {r.analyzedBy} — Day chi la ket qua ho tro, can tham khao bac si de chan doan chinh xac.</p>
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

function ConfididenceBar({ score }: { score: number }) {
  return <ConfidenceBar score={score} />;
}
