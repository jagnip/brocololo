import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getCatalogPage } from "@/lib/db/catalog";

const cursorText = z.string().min(1).refine((value) => !value.includes("\0"));
const cursorSchema = z.object({
  categoryOrder: z.number().int().min(-2147483648).max(2147483647),
  categoryId: cursorText,
  name: cursorText,
  kind: z.enum(["ingredient", "shoppingItem"]),
  id: cursorText,
});

export async function GET(request: NextRequest) {
  const { id: userId } = await requireUser();
  const params = request.nextUrl.searchParams;
  let cursor;
  const rawCursor = params.get("cursor");
  if (rawCursor !== null) {
    try {
      const parsed = cursorSchema.safeParse(JSON.parse(rawCursor));
      if (!parsed.success) return NextResponse.json({ error: "Invalid cursor" }, { status: 400 });
      cursor = parsed.data;
    } catch {
      return NextResponse.json({ error: "Invalid cursor" }, { status: 400 });
    }
  }
  if ([params.get("q"), params.get("category")].some((value) => value?.includes("\0"))) {
    return NextResponse.json({ error: "Invalid filter" }, { status: 400 });
  }
  return NextResponse.json(await getCatalogPage({
    userId,
    q: params.get("q") ?? undefined,
    categorySlug: params.get("category") ?? undefined,
    cursor,
  }));
}
