import { Suspense } from "react";
import { requireAdmin } from "@/lib/dal";
import { getAdminDashboardAnalytics } from "@/lib/queries/admin";
import { getNotificationsForUser } from "@/lib/queries/student";
import { AdminShell } from "@/components/admin-shell";
import { AdminDashboardClient } from "@/components/admin-dashboard-client";

async function AdminDashboardContent() {
  const admin = await requireAdmin();
  const [analytics, notifData] = await Promise.all([
    getAdminDashboardAnalytics("all"),
    getNotificationsForUser(admin.id),
  ]);

  return (
    <AdminShell admin={admin} unreadNotifications={notifData.unreadCount}>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-extrabold text-[#0b1f3a]">
            Dashboard ng Tagapangasiwa
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Pangkalahatang pagsusuri ng plataporma, mga piyesa, pakikinig, at aktibidad ng
            mga mag-aaral.
          </p>
        </div>
        <AdminDashboardClient initialData={analytics} />
      </div>
    </AdminShell>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fbff] p-8" />}>
      <AdminDashboardContent />
    </Suspense>
  );
}
