import { AppLayout } from "@/components/layout/AppLayout";
import { useListPatients } from "@workspace/api-client-react";
import { Users, Search } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";

export default function DoctorPatients() {
  const { data, isLoading } = useListPatients({});
  const [search, setSearch] = useState("");

  const filtered = data?.patients?.filter(p =>
    p.fullName.toLowerCase().includes(search.toLowerCase()) ||
    p.email.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  return (
    <AppLayout allowedRoles={["doctor"]}>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Danh sach benh nhan</h1>
          <p className="text-sm text-gray-500">Xem thong tin va lich su benh nhan</p>
        </div>

        <div className="relative">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Tim kiem theo ten, email..."
            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Dang tai...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-100">
            <Users className="w-12 h-12 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500">Khong tim thay benh nhan</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Benh nhan</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Gioi tinh</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Dien thoai</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Nhom mau</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Di ung</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase px-5 py-3">Hanh dong</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(p => (
                  <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-semibold text-sm flex-shrink-0">
                          {p.fullName.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-sm text-gray-900">{p.fullName}</p>
                          <p className="text-xs text-gray-500">{p.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-600">
                      {p.gender === "male" ? "Nam" : p.gender === "female" ? "Nu" : "Khac"}
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-600">{p.phone ?? "—"}</td>
                    <td className="px-5 py-4">
                      {p.bloodType ? (
                        <span className="text-xs bg-red-50 text-red-700 px-2 py-0.5 rounded-full font-medium">{p.bloodType}</span>
                      ) : <span className="text-sm text-gray-400">—</span>}
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-600 max-w-xs truncate">{p.allergies ?? "—"}</td>
                    <td className="px-5 py-4">
                      <Link href={`/doctor/medical-records?patientId=${p.id}`}>
                        <button className="text-xs px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">Xem ho so</button>
                      </Link>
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
