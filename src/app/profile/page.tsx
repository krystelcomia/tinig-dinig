import { Suspense } from "react";
import { requireStudent } from "@/lib/dal";
import { getNotificationsForUser } from "@/lib/queries/student";
import { StudentShell } from "@/components/student-shell";
import { ProfileClient } from "@/components/profile-client";

async function ProfileContent() {
  const user = await requireStudent();
  const notifData = await getNotificationsForUser(user.id);

  return (
    <StudentShell user={user} unreadNotifications={notifData.unreadCount}>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-extrabold text-[#0b1f3a]">
            Profile at Mga Setting
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Pamahalaan ang iyong impormasyon, kagustuhan sa pagbabasa, at seguridad ng
            account.
          </p>
        </div>
        <ProfileClient user={user} />
      </div>
    </StudentShell>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fbff] p-8" />}>
      <ProfileContent />
    </Suspense>
  );
}
