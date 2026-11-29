import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/dal";
import {
  getAdminDashboardAnalytics,
  getAdminListeningAnalytics,
  type DatePreset,
} from "@/lib/queries/admin";

export async function GET(request: Request) {
  const user = await getApiUser(request);
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Hindi awtorisado." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const scope = searchParams.get("scope") || "dashboard";

  if (scope === "listening") {
    const data = await getAdminListeningAnalytics({
      pieceId: searchParams.get("pieceId") || undefined,
      studentId: searchParams.get("studentId") || undefined,
      from: searchParams.get("from") || undefined,
      to: searchParams.get("to") || undefined,
    });
    return NextResponse.json(data);
  }

  const presetRaw = searchParams.get("preset") || "all";
  const preset: DatePreset =
    presetRaw === "today" ||
    presetRaw === "week" ||
    presetRaw === "month" ||
    presetRaw === "year" ||
    presetRaw === "custom"
      ? presetRaw
      : "all";

  const data = await getAdminDashboardAnalytics(
    preset,
    searchParams.get("from"),
    searchParams.get("to")
  );

  return NextResponse.json(data);
}
