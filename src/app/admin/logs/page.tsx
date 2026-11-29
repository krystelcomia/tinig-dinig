import { Suspense } from "react";
import { ClipboardList } from "lucide-react";
import { requireAdmin } from "@/lib/dal";
import { getAdminAnnouncementsAndLogs } from "@/lib/queries/admin";
import { getNotificationsForUser } from "@/lib/queries/student";
import { AdminShell } from "@/components/admin-shell";

async function AdminLogsContent() {
  const admin = await requireAdmin();
  const [{ logs }, notifData] = await Promise.all([
    getAdminAnnouncementsAndLogs(),
    getNotificationsForUser(admin.id),
  ]);

  return (
    <AdminShell admin={admin} unreadNotifications={notifData.unreadCount}>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-extrabold text-[#0b1f3a]">
            Talaan ng Aktibidad ng Tagapangasiwa
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Hindi mababagong talaan ng lahat ng mahahalagang aksyon ng tagapangasiwa.
          </p>
        </div>

        <div className="overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-xs">
          {logs.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">
              <ClipboardList className="mx-auto h-9 w-9 text-blue-300" />
              <p className="mt-2">Wala pang naitatalang admin log.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-blue-100 bg-[#f8fbff] text-xs font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Petsa at Oras</th>
                    <th className="px-4 py-3.5">Tagapangasiwa</th>
                    <th className="px-4 py-3.5">Aksyon</th>
                    <th className="px-4 py-3.5">Kaugnay na Rekord</th>
                    <th className="px-5 py-3.5">Detalye</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-50">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-blue-50/30">
                      <td className="px-5 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString("fil-PH")}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-bold text-[#0b1f3a]">
                        {log.adminName}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#1d4ed8]">
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="font-semibold text-[#0b1f3a]">{log.entityLabel}</p>
                        <p className="text-slate-400 uppercase text-[10px]">
                          {log.entityType}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-[11px] text-slate-500">
                        {log.details && Object.keys(log.details).length > 0
                          ? JSON.stringify(log.details)
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}

export default function AdminLogsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fbff] p-8" />}>
      <AdminLogsContent />
    </Suspense>
  );
}
