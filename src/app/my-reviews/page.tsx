import { Suspense } from "react";
import { requireStudent } from "@/lib/dal";
import { getNotificationsForUser, getStudentReviewsList } from "@/lib/queries/student";
import { StudentShell } from "@/components/student-shell";
import { MyReviewsClient } from "@/components/my-reviews-client";

async function MyReviewsContent() {
  const user = await requireStudent();
  const [items, notifData] = await Promise.all([
    getStudentReviewsList(user.id),
    getNotificationsForUser(user.id),
  ]);

  return (
    <StudentShell user={user} unreadNotifications={notifData.unreadCount}>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-extrabold text-[#0b1f3a]">
            Aking mga Rating at Puna
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Tingnan, i-edit, o burahin ang iyong mga naipasang rating sa mga piyesa.
          </p>
        </div>
        <MyReviewsClient initialItems={items} />
      </div>
    </StudentShell>
  );
}

export default function MyReviewsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fbff] p-8" />}>
      <MyReviewsContent />
    </Suspense>
  );
}
