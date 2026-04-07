import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useListUsers, useUpdateUser } from "@workspace/api-client-react";
import { Users, Search, UserCheck, UserX, ShieldCheck } from "lucide-react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { getListUsersQueryKey } from "@workspace/api-client-react";

const roleLabel: Record<string, string> = { admin: "Quan tri vien", doctor: "Bac si", patient: "Benh nhan" };
const roleColor: Record<string, string> = { admin: "bg-purple-50 text-purple-700", doctor: "bg-blue-50 text-blue-700", patient: "bg-teal-50 text-teal-700" };

export default function AdminUsers() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const { data, isLoading } = useListUsers({ role: roleFilter !== "all" ? roleFilter as any : undefined });
  const toggleStatus = useUpdateUser({
    mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getListUsersQueryKey() }) }
  });

  const filtered = data?.users?.filter(u =>
    u.fullName.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  return (
    <AppLayout allowedRoles={["admin"]}>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Quan ly nguoi dung</h1>
            <p className="text-sm text-gray-500">Kiem soat tai khoan va quyen truy cap he thong</p>
          </div>
        </div>

        <div className="flex gap-3 flex-wrap">
          <div className="relative flex-1 min-w-64">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
            <input type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Tim kiem theo ten, email..."
              className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="flex gap-2">
            {["all", "admin", "doctor", "patient"].map(r => (
              <button key={r} onClick={() => setRoleFilter(r)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${roleFilter === r ? "bg-blue-600 text-white" : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
                {r === "all" ? "Tat ca" : roleLabel[r]}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Dang tai...</div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Nguoi dung</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Vai tro</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Dien thoai</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Ngay tao</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Trang thai</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Hanh dong</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.length === 0 ? (
                  <tr><td colSpan={6} className="py-12 text-center text-gray-400">Khong tim thay nguoi dung</td></tr>
                ) : filtered.map(u => (
                  <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-teal-400 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                          {u.fullName.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-sm text-gray-900">{u.fullName}</p>
                          <p className="text-xs text-gray-500">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${roleColor[u.role] ?? "bg-gray-50 text-gray-700"}`}>
                        {roleLabel[u.role] ?? u.role}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-600">{u.phone ?? "—"}</td>
                    <td className="px-5 py-4 text-sm text-gray-500">{format(new Date(u.createdAt), "dd/MM/yyyy")}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium ${u.isActive ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
                        <div className={`w-1.5 h-1.5 rounded-full ${u.isActive ? "bg-green-500" : "bg-red-500"}`} />
                        {u.isActive ? "Dang hoat dong" : "Da vo hieu hoa"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {u.role !== "admin" && (
                        <button
                          onClick={() => toggleStatus.mutate({ id: u.id, data: { isActive: !u.isActive } })}
                          disabled={toggleStatus.isPending}
                          className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors ${u.isActive ? "border-red-200 text-red-600 hover:bg-red-50" : "border-green-200 text-green-600 hover:bg-green-50"}`}
                        >
                          {u.isActive ? <><UserX className="w-3 h-3" /> Vo hieu hoa</> : <><UserCheck className="w-3 h-3" /> Kich hoat</>}
                        </button>
                      )}
                      {u.role === "admin" && (
                        <span className="flex items-center gap-1 text-xs text-gray-400">
                          <ShieldCheck className="w-3 h-3" /> Admin
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
