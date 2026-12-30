import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";
import { getCatalogPage } from "@/lib/db/catalog";

vi.mock("@/lib/auth/session", () => ({ requireUser: vi.fn().mockResolvedValue({ id: "me" }) }));
vi.mock("@/lib/db/catalog", () => ({ getCatalogPage: vi.fn().mockResolvedValue({ items: [], counts: {}, nextCursor: null }) }));

describe("GET /api/catalog", () => {
  beforeEach(() => vi.clearAllMocks());

  it("passes authenticated user, filters and a valid cursor to the query", async () => {
    const cursor = { categoryOrder: 1, categoryId: "a", name: "Milk", kind: "ingredient", id: "i" };
    const params = new URLSearchParams({ q: "milk", category: "dairy", cursor: JSON.stringify(cursor) });
    const response = await GET(new NextRequest(`http://localhost/api/catalog?${params}`));
    expect(response.status).toBe(200);
    expect(getCatalogPage).toHaveBeenCalledWith({ userId: "me", q: "milk", categorySlug: "dairy", cursor });
  });

  it.each(["", "not json", JSON.stringify({ categoryOrder: 2147483648, categoryId: "a", name: "x", kind: "ingredient", id: "i" }), JSON.stringify({ categoryOrder: 1, categoryId: "a", name: "x\0", kind: "ingredient", id: "i" })])("rejects malformed cursor %s", async (cursor) => {
    const response = await GET(new NextRequest(`http://localhost/api/catalog?${new URLSearchParams({ cursor })}`));
    expect(response.status).toBe(400);
    expect(getCatalogPage).not.toHaveBeenCalled();
  });

  it("rejects NUL in filters", async () => {
    const response = await GET(new NextRequest(`http://localhost/api/catalog?${new URLSearchParams({ q: "a\0b" })}`));
    expect(response.status).toBe(400);
    expect(getCatalogPage).not.toHaveBeenCalled();
  });
});
