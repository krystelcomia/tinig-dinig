import { Suspense } from "react";
import { requireAdmin } from "@/lib/dal";
import { getAdminPiecesList, getAdminReviewsList } from "@/lib/queries/admin";
import { getNotificationsForUser } from "@/lib/queries/student";
import { AdminShell } from "@/components/admin-shell";
import { AdminReviewsClient } from "@/components/admin-reviews-client";

async function AdminReviewsContent() {
  const admin = await requireAdmin();
  const [reviews, pieces, notifData] = await Promise.all([
    getAdminReviewsList(),
    getAdminPiecesList(),
    getNotificationsForUser(admin.id),
  ]);

  return (
    <AdminShell admin={admin} unreadNotifications={notifData.unreadCount}>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-extrabold text-[#0b1f3a]">
            Pamamahala ng Rating at Puna
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Suriin, itago, o alisin ang mga puna ng mag-aaral habang awtomatikong ina-update
            ang average rating ng mga piyesa.
          </p>
        </div>
        <AdminReviewsClient
          initialReviews={reviews}
          pieceOptions={pieces.map((p) => ({ id: p.id, title: p.title }))}
        />
      </div>
    </AdminShell>
  );
}

export default function AdminReviewsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fbff] p-8" />}>
      <AdminReviewsContent />
    </Suspense>
  );
}
