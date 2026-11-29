import { Suspense } from "react";
import { requireAdmin } from "@/lib/dal";
import { getAdminListeningAnalytics } from "@/lib/queries/admin";
import { getNotificationsForUser } from "@/lib/queries/student";
import { AdminShell } from "@/components/admin-shell";
import { AdminAnalyticsClient } from "@/components/admin-analytics-client";

async function AdminAnalyticsContent() {
  const admin = await requireAdmin();
  const [analytics, notifData] = await Promise.all([
    getAdminListeningAnalytics(),
    getNotificationsForUser(admin.id),
  ]);

  return (
    <AdminShell admin={admin} unreadNotifications={notifData.unreadCount}>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-extrabold text-[#0b1f3a]">
            Analitika ng Pakikinig
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Detalyadong tala ng playback sessions, completion rates, at aktibidad bawat
            piyesa at mag-aaral.
          </p>
        </div>
        <AdminAnalyticsClient initialData={analytics} />
      </div>
    </AdminShell>
  );
}

export default function AdminAnalyticsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fbff] p-8" />}>
      <AdminAnalyticsContent />
    </Suspense>
  );
}
