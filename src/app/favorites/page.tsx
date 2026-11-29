import { Suspense } from "react";
import { requireStudent } from "@/lib/dal";
import { getNotificationsForUser, getStudentFavoritesList } from "@/lib/queries/student";
import { StudentShell } from "@/components/student-shell";
import { FavoritesClient } from "@/components/favorites-client";

async function FavoritesContent() {
  const user = await requireStudent();
  const [items, notifData] = await Promise.all([
    getStudentFavoritesList(user.id),
    getNotificationsForUser(user.id),
  ]);

  return (
    <StudentShell user={user} unreadNotifications={notifData.unreadCount}>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-extrabold text-[#0b1f3a]">
            Mga Paboritong Piyesa
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Ang iyong personal na koleksyon ng mga piling akdang pampanitikan.
          </p>
        </div>
        <FavoritesClient initialItems={items} />
      </div>
    </StudentShell>
  );
}

export default function FavoritesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fbff] p-8" />}>
      <FavoritesContent />
    </Suspense>
  );
}
