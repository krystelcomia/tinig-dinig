import { Suspense } from "react";
import { requireAdmin } from "@/lib/dal";
import { getAdminAccountsList, getAdminStudentsList } from "@/lib/queries/admin";
import { getNotificationsForUser } from "@/lib/queries/student";
import { AdminShell } from "@/components/admin-shell";
import { AdminStudentsClient } from "@/components/admin-students-client";

async function AdminStudentsContent() {
  const admin = await requireAdmin();
  const [students, admins, notifData] = await Promise.all([
    getAdminStudentsList(),
    getAdminAccountsList(),
    getNotificationsForUser(admin.id),
  ]);

  return (
    <AdminShell admin={admin} unreadNotifications={notifData.unreadCount}>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-extrabold text-[#0b1f3a]">
            Pamamahala ng Account ng mga Mag-aaral
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Subaybayan at ikonekta ang mga nakarehistrong mag-aaral, aktibidad ng
            pakikinig, at katayuan ng account.
          </p>
        </div>
        <AdminStudentsClient
          initialStudents={students}
          admins={admins}
          currentAdminId={admin.id}
        />
      </div>
    </AdminShell>
  );
}

export default function AdminStudentsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fbff] p-8" />}>
      <AdminStudentsContent />
    </Suspense>
  );
}
