"use client";

import { useState } from "react";
import { Megaphone, Send, Loader2, Bell } from "lucide-react";
import { toast } from "sonner";

interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  targetGroup: string;
  publishedAt: Date | string;
  authorName: string | null;
}

interface AdminNotifItem {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: Date | string;
}

export function AdminAnnouncementsClient({
  initialAnnouncements,
  initialNotifications,
}: {
  initialAnnouncements: AnnouncementItem[];
  initialNotifications: AdminNotifItem[];
}) {
  const [announcements, setAnnouncements] = useState(initialAnnouncements);
  const [notifications, setNotifications] = useState(initialNotifications);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [targetGroup, setTargetGroup] = useState<"active_students" | "all_students">(
    "active_students"
  );
  const [sending, setSending] = useState(false);

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;

    setSending(true);
    try {
      const res = await fetch("/api/admin/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          body: body.trim(),
          targetGroup,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        announcement?: AnnouncementItem;
        recipientsCount?: number;
      };
      if (!res.ok || !data.announcement) {
        toast.error(data.error || "Nabigo sa pagpapadala ng anunsyo.");
        return;
      }
      setAnnouncements((prev) => [data.announcement!, ...prev]);
      setTitle("");
      setBody("");
      toast.success(
        `Naipadala ang anunsyo sa ${data.recipientsCount ?? 0} mag-aaral!`
      );
    } finally {
      setSending(false);
    }
  }

  async function markAllAdminNotifsRead() {
    const res = await fetch("/api/student/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    if (res.ok) {
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      toast.success("Namarkahan lahat bilang nabasa.");
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        {/* Composer */}
        <form
          onSubmit={handlePublish}
          className="space-y-4 rounded-3xl border border-blue-100 bg-white p-6 shadow-xs"
        >
          <div className="flex items-center gap-2.5">
            <Megaphone className="h-5 w-5 text-[#1d4ed8]" />
            <h2 className="font-serif text-xl font-bold text-[#0b1f3a]">
              Gumawa ng Bagong Anunsyo
            </h2>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
              Pamagat ng Anunsyo
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Hal. Bagong Koleksyon ng mga Tula para sa Buwan ng Wika"
              className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#1d4ed8]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
              Mensahe
            </label>
            <textarea
              rows={4}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Isulat ang detalye ng anunsyo para sa mga mag-aaral..."
              className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#1d4ed8]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              value={targetGroup}
              onChange={(e) =>
                setTargetGroup(e.target.value as "active_students" | "all_students")
              }
              className="rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-bold text-[#0b1f3a]"
            >
              <option value="active_students">Mga Aktibong Mag-aaral Lamang</option>
              <option value="all_students">Lahat ng Mag-aaral</option>
            </select>

            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1d4ed8] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1e40af] disabled:opacity-60"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>Ilathala at Ipadala</span>
            </button>
          </div>
        </form>

        {/* Published Announcements */}
        <section className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xs">
          <h3 className="font-serif text-lg font-bold text-[#0b1f3a]">
            Mga Nailathalang Anunsyo ({announcements.length})
          </h3>
          {announcements.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">Wala pang naipapadalang anunsyo.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {announcements.map((a) => (
                <article
                  key={a.id}
                  className="rounded-2xl border border-blue-50 bg-[#f8fbff] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-bold text-sm text-[#0b1f3a]">{a.title}</h4>
                    <span className="text-[11px] text-slate-400">
                      {new Date(a.publishedAt).toLocaleDateString("fil-PH")}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{a.body}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Admin Notifications Feed */}
      <div className="lg:col-span-5">
        <section className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-blue-50 pb-4">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-[#1d4ed8]" />
              <h2 className="font-serif text-lg font-bold text-[#0b1f3a]">
                Mga Abiso sa Admin
              </h2>
            </div>
            {notifications.some((n) => !n.isRead) && (
              <button
                type="button"
                onClick={markAllAdminNotifsRead}
                className="text-xs font-bold text-[#1d4ed8] hover:underline"
              >
                Markahang Nabasa
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              Wala pang abiso mula sa aktibidad ng mag-aaral.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-2xl border p-3.5 text-xs ${
                    n.isRead
                      ? "border-blue-50 bg-white"
                      : "border-blue-200 bg-blue-50/50"
                  }`}
                >
                  <p className="font-bold text-[#0b1f3a]">{n.title}</p>
                  <p className="mt-1 text-slate-600">{n.message}</p>
                  <p className="mt-1.5 text-[10px] text-slate-400">
                    {new Date(n.createdAt).toLocaleString("fil-PH")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
