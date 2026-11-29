import { Suspense } from "react";
import { requireStudent } from "@/lib/dal";
import { getNotificationsForUser } from "@/lib/queries/student";
import { StudentShell } from "@/components/student-shell";
import { NotificationsClient } from "@/components/notifications-client";

async function NotificationsContent() {
  const user = await requireStudent();
  const notifData = await getNotificationsForUser(user.id);

  return (
    <StudentShell user={user} unreadNotifications={notifData.unreadCount}>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-extrabold text-[#0b1f3a]">
            Mga Abiso at Anunsyo
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manatiling updated sa mga bagong akda at mahahalagang paalala ng plataporma.
          </p>
        </div>
        <NotificationsClient initialItems={notifData.items} />
      </div>
    </StudentShell>
  );
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fbff] p-8" />}>
      <NotificationsContent />
    </Suspense>
  );
}
