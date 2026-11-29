import { Suspense } from "react";
import { requireStudent } from "@/lib/dal";
import { getNotificationsForUser, getStudentHistoryList } from "@/lib/queries/student";
import { StudentShell } from "@/components/student-shell";
import { HistoryClient } from "@/components/history-client";

async function HistoryContent() {
  const user = await requireStudent();
  const [items, notifData] = await Promise.all([
    getStudentHistoryList(user.id, "all"),
    getNotificationsForUser(user.id),
  ]);

  return (
    <StudentShell user={user} unreadNotifications={notifData.unreadCount}>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-extrabold text-[#0b1f3a]">
            Kasaysayan ng Pakikinig
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Subaybayan ang iyong mga pinakinggang akda, oras ng pakikinig, at katayuan ng
            pagtatapos.
          </p>
        </div>
        <HistoryClient items={items} />
      </div>
    </StudentShell>
  );
}

export default function HistoryPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fbff] p-8" />}>
      <HistoryContent />
    </Suspense>
  );
}
