import { AppLayout } from "@/components/layout/AppLayout";
import { useListMedicalRecords } from "@workspace/api-client-react";
import { FileText, Download } from "lucide-react";
import { format } from "date-fns";

export default function PatientMedicalRecords() {
  const { data, isLoading } = useListMedicalRecords({});

  return (
    <AppLayout allowedRoles={["patient"]}>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Ho so benh an</h1>
            <p className="text-sm text-gray-500">Toan bo lich su kham va dieu tri</p>
          </div>
        </div>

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
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                      <FileText className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Ho so benh an #{r.id}</h3>
                      <p className="text-xs text-gray-500">{format(new Date(r.createdAt), "dd/MM/yyyy HH:mm")}</p>
                    </div>
                  </div>
                  <button className="flex items-center gap-1.5 text-sm text-blue-600 hover:underline">
                    <Download className="w-4 h-4" />
                    Tai xuong
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {r.doctorName && (
                    <div>
                      <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Bac si phu trach</p>
                      <p className="text-sm text-gray-800">{r.doctorName}</p>
                    </div>
                  )}
                  {r.diagnosis && (
                    <div>
                      <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Chan doan</p>
                      <p className="text-sm text-gray-800">{r.diagnosis}</p>
                    </div>
                  )}
                  {r.treatment && (
                    <div className="md:col-span-2">
                      <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Phuong phap dieu tri</p>
                      <p className="text-sm text-gray-800">{r.treatment}</p>
                    </div>
                  )}
                  {r.notes && (
                    <div className="md:col-span-2 bg-gray-50 rounded-lg p-3">
                      <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Ghi chu</p>
                      <p className="text-sm text-gray-700">{r.notes}</p>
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
