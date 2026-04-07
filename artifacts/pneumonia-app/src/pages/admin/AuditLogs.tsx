import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useListAuditLogs } from "@workspace/api-client-react";
import { ShieldCheck, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { format } from "date-fns";

const actionColors: Record<string, string> = {
  CREATE: "bg-green-50 text-green-700",
  UPDATE: "bg-blue-50 text-blue-700",
  DELETE: "bg-red-50 text-red-700",
  LOGIN: "bg-teal-50 text-teal-700",
  LOGOUT: "bg-gray-50 text-gray-700",
  CONFIRM: "bg-purple-50 text-purple-700",
  CANCEL: "bg-orange-50 text-orange-700",
  UPLOAD: "bg-indigo-50 text-indigo-700",
  ANALYZE: "bg-pink-50 text-pink-700",
};

export default function AdminAuditLogs() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const limit = 20;
  const { data, isLoading } = useListAuditLogs({ page, limit });

  const logs = data?.logs ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / limit);

  const filtered = logs.filter(l =>
    !search || l.action?.toLowerCase().includes(search.toLowerCase()) ||
    l.entity?.toLowerCase().includes(search.toLowerCase()) ||
    l.userName?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppLayout allowedRoles={["admin"]}>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Nhat ky he thong</h1>
          <p className="text-sm text-gray-500">Theo doi toan bo hoat dong trong he thong ({total.toLocaleString()} ban ghi)</p>
        </div>

        <div className="relative">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Tim kiem theo hanh dong, doi tuong, nguoi dung..."
            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Dang tai...</div>
        ) : (
          <>
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Thoi gian</th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Nguoi dung</th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Hanh dong</th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Doi tuong</th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Chi tiet</th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.length === 0 ? (
                    <tr><td colSpan={6} className="py-12 text-center text-gray-400">
                      <ShieldCheck className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      Khong co ban ghi
                    </td></tr>
                  ) : filtered.map(log => (
                    <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-3 text-xs text-gray-500 whitespace-nowrap">{format(new Date(log.createdAt), "dd/MM/yyyy HH:mm:ss")}</td>
                      <td className="px-5 py-3">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{log.userName ?? "He thong"}</p>
                          {log.userRole && <p className="text-xs text-gray-400">{log.userRole === "admin" ? "Admin" : log.userRole === "doctor" ? "Bac si" : "Benh nhan"}</p>}
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`text-xs px-2.5 py-1 rounded-full font-semibold uppercase ${actionColors[log.action] ?? "bg-gray-50 text-gray-700"}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-sm text-gray-600">{log.entity}{log.entityId ? ` #${log.entityId}` : ""}</td>
                      <td className="px-5 py-3 text-xs text-gray-500 max-w-xs truncate">{log.details ?? "—"}</td>
                      <td className="px-5 py-3 text-xs text-gray-400">{log.ipAddress ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">Trang {page}/{totalPages} · {total} ban ghi</p>
                <div className="flex gap-2">
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                    className="p-2 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50 disabled:opacity-40">
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                    className="p-2 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50 disabled:opacity-40">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
