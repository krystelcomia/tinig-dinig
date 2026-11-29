import { Suspense } from "react";
import { requireAdmin } from "@/lib/dal";
import { getAdminPiecesList } from "@/lib/queries/admin";
import { getPopularGenresWithCounts } from "@/lib/queries/public";
import { getNotificationsForUser } from "@/lib/queries/student";
import { AdminShell } from "@/components/admin-shell";
import { AdminPiecesClient } from "@/components/admin-pieces-client";

async function AdminPiecesContent() {
  const admin = await requireAdmin();
  const [pieces, genres, notifData] = await Promise.all([
    getAdminPiecesList(),
    getPopularGenresWithCounts(),
    getNotificationsForUser(admin.id),
  ]);

  return (
    <AdminShell admin={admin} unreadNotifications={notifData.unreadCount}>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-extrabold text-[#0b1f3a]">
            Pamamahala ng mga Piyesa
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Magdagdag ng video, audio, o tekstong akda, bumuo at magberipika ng Filipino
            transkrip, at mamahala ng paglathala.
          </p>
        </div>
        <AdminPiecesClient
          initialPieces={pieces}
          genres={genres.map((g) => ({ id: g.id, name: g.name }))}
        />
      </div>
    </AdminShell>
  );
}

export default function AdminPiecesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fbff] p-8" />}>
      <AdminPiecesContent />
    </Suspense>
  );
}
