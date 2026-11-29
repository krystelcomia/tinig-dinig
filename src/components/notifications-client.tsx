"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Megaphone, Sparkles, ArrowRight } from "lucide-react";
import { toast } from "sonner";

interface NotificationRow {
  id: string;
  type: string;
  title: string;
  message: string;
  linkUrl: string | null;
  isRead: boolean;
  createdAt: Date | string;
}

export function NotificationsClient({
  initialItems,
}: {
  initialItems: NotificationRow[];
}) {
  const [items, setItems] = useState(initialItems);
  const [loadingAll, setLoadingAll] = useState(false);

  const unreadCount = items.filter((n) => !n.isRead).length;

  async function markOne(id: string) {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    await fetch("/api/student/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
  }

  async function markAll() {
    setLoadingAll(true);
    try {
      const res = await fetch("/api/student/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });
      if (res.ok) {
        setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
        toast.success("Lahat ng abiso ay namarkahan nang nabasa.");
      }
    } finally {
      setLoadingAll(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-slate-600">
          {unreadCount > 0
            ? `${unreadCount} hindi pa nababasang abiso`
            : "Nabasa mo na ang lahat ng abiso"}
        </p>
        {unreadCount > 0 && (
          <button
            type="button"
            disabled={loadingAll}
            onClick={markAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-4 py-2 text-xs font-bold text-[#1d4ed8] hover:bg-blue-50"
          >
            <CheckCheck className="h-4 w-4" />
            <span>Markahan Lahat Bilang Nabasa</span>
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-blue-200 bg-white p-12 text-center">
          <Bell className="mx-auto h-10 w-10 text-blue-300" />
          <h2 className="mt-3 font-serif text-lg font-bold text-[#0b1f3a]">
            Wala pang abiso sa ngayon
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Dito lalabas ang mga bagong nailathalang piyesa at anunsyo mula sa guro.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.isRead && markOne(n.id)}
              className={`rounded-2xl border p-5 transition ${
                n.isRead
                  ? "border-blue-50 bg-white"
                  : "border-blue-200 bg-blue-50/50 shadow-2xs"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      n.type === "announcement"
                        ? "bg-amber-50 text-amber-600"
                        : "bg-blue-100 text-[#1d4ed8]"
                    }`}
                  >
                    {n.type === "announcement" ? (
                      <Megaphone className="h-4 w-4" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm text-[#0b1f3a]">{n.title}</h3>
                      {!n.isRead && (
                        <span className="h-2 w-2 rounded-full bg-[#1d4ed8]" />
                      )}
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                    <p className="mt-2 text-[11px] text-slate-400">
                      {new Date(n.createdAt).toLocaleString("fil-PH")}
                    </p>
                  </div>
                </div>

                {n.linkUrl && (
                  <Link
                    href={n.linkUrl}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-[#1d4ed8] shadow-2xs hover:bg-blue-50"
                  >
                    <span>Buksan</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
