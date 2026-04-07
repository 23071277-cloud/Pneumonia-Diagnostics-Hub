import { AppLayout } from "@/components/layout/AppLayout";
import { useListPrescriptions } from "@workspace/api-client-react";
import { PillIcon, Calendar, Download } from "lucide-react";
import { format } from "date-fns";

export default function PatientPrescriptions() {
  const { data, isLoading } = useListPrescriptions({});

  return (
    <AppLayout allowedRoles={["patient"]}>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Don thuoc cua toi</h1>
          <p className="text-sm text-gray-500">Cac don thuoc duoc ke boi bac si</p>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Dang tai...</div>
        ) : (data?.prescriptions?.length ?? 0) === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-100">
            <PillIcon className="w-12 h-12 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500">Chua co don thuoc nao</p>
          </div>
        ) : (
          <div className="space-y-4">
            {data?.prescriptions?.map(p => (
              <div key={p.id} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-gray-100 bg-blue-50 flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-900">Don thuoc #{p.id}</h3>
                    <p className="text-sm text-gray-600">Bac si: {p.doctorName}</p>
                    <p className="text-xs text-gray-500">{format(new Date(p.createdAt), "dd/MM/yyyy")}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {p.validUntil && (
                      <span className="text-xs text-gray-500 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        HHL: {p.validUntil}
                      </span>
                    )}
                    <button className="flex items-center gap-1.5 text-sm text-blue-600 hover:underline">
                      <Download className="w-4 h-4" /> Tai xuong
                    </button>
                  </div>
                </div>
                <div className="p-5">
                  <h4 className="text-sm font-semibold text-gray-700 mb-3">Danh sach thuoc</h4>
                  <div className="space-y-2">
                    {(p.medications as any[])?.map((med, idx) => (
                      <div key={idx} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                        <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 text-blue-700 text-xs font-bold">{idx + 1}</div>
                        <div className="flex-1">
                          <p className="font-semibold text-sm text-gray-900">{med.name}</p>
                          <div className="flex gap-3 text-xs text-gray-600 mt-0.5">
                            <span>Lieu: {med.dosage}</span>
                            <span>•</span>
                            <span>Tan suat: {med.frequency}</span>
                            <span>•</span>
                            <span>Thoi gian: {med.duration}</span>
                          </div>
                          {med.notes && <p className="text-xs text-gray-400 mt-0.5">{med.notes}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                  {p.instructions && (
                    <div className="mt-4 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                      <p className="text-xs font-semibold text-yellow-800 mb-1">Huong dan su dung</p>
                      <p className="text-sm text-yellow-900">{p.instructions}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
