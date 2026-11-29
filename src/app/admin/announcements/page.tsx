import { Suspense } from "react";
import { requireAdmin } from "@/lib/dal";
import { getAdminAnnouncementsAndLogs } from "@/lib/queries/admin";
import { getNotificationsForUser } from "@/lib/queries/student";
import { AdminShell } from "@/components/admin-shell";
import { AdminAnnouncementsClient } from "@/components/admin-announcements-client";

async function AdminAnnouncementsContent() {
  const admin = await requireAdmin();
  const [{ announcements }, notifData] = await Promise.all([
    getAdminAnnouncementsAndLogs(),
    getNotificationsForUser(admin.id),
  ]);

  return (
    <AdminShell admin={admin} unreadNotifications={notifData.unreadCount}>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-extrabold text-[#0b1f3a]">
            Mga Anunsyo at Abiso
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Magpadala ng opisyal na anunsyo sa mga mag-aaral at subaybayan ang mga abiso sa
            plataporma.
          </p>
        </div>
        <AdminAnnouncementsClient
          initialAnnouncements={announcements}
          initialNotifications={notifData.items}
        />
      </div>
    </AdminShell>
  );
}

export default function AdminAnnouncementsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fbff] p-8" />}>
      <AdminAnnouncementsContent />
    </Suspense>
  );
}
