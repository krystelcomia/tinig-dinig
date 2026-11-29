import { NextResponse } from "next/server";
import { explorePublishedPieces, getPopularGenresWithCounts } from "@/lib/queries/public";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || undefined;
  const genre = searchParams.get("genre") || undefined;
  const typeParam = searchParams.get("type") || "all";
  const sortParam = searchParams.get("sort") || "recent";
  const page = Number(searchParams.get("page") || "1");
  const pageSize = Number(searchParams.get("pageSize") || "12");

  try {

    const type =
      typeParam === "audio" || typeParam === "video" || typeParam === "text"
        ? typeParam
        : "all";
    const sort =
      sortParam === "popular" ||
      sortParam === "highest_rated" ||
      sortParam === "alphabetical"
        ? sortParam
        : "recent";

    const [result, genres] = await Promise.all([
      explorePublishedPieces({ q, genre, type, sort, page, pageSize }),
      getPopularGenresWithCounts(),
    ]);

    return NextResponse.json({ ...result, genres });
  } catch (error) {
    console.error("Failed to load pieces:", error);
    return NextResponse.json({ error: "Nabigo sa pagkuha ng mga piyesa." }, { status: 500 });
  }
}
