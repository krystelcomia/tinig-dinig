import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getApiUser } from "@/lib/dal";
import { getNotificationsForUser } from "@/lib/queries/student";
import { getDb, notifications } from "@/db";

export async function GET(request: Request) {
  const user = await getApiUser(request);
  if (!user) {
    return NextResponse.json({ error: "Hindi awtorisado." }, { status: 401 });
  }

  const data = await getNotificationsForUser(user.id);
  return NextResponse.json(data);
}

const MarkReadSchema = z.object({
  id: z.string().uuid().optional(),
  markAll: z.boolean().optional(),
});

export async function PATCH(request: Request) {
  const user = await getApiUser(request);
  if (!user) {
    return NextResponse.json({ error: "Hindi awtorisado." }, { status: 401 });
  }

  try {
    const raw = await request.json();
    const parsed = MarkReadSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const db = getDb();
    if (parsed.data.markAll) {
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(eq(notifications.userId, user.id));
    } else if (parsed.data.id) {
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(
          and(eq(notifications.id, parsed.data.id), eq(notifications.userId, user.id))
        );
    }

    const updated = await getNotificationsForUser(user.id);
    return NextResponse.json(updated);
  } catch (error) {
    console.error("Mark notification read error:", error);
    return NextResponse.json({ error: "Nabigo sa pag-update ng abiso." }, { status: 500 });
  }
}
