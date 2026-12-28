import { describe, expect, it, vi } from "vitest";
import type { Prisma } from "@/src/generated/client";
import { assertCatalogIngredients, ingredientVisibilityWhere } from "./ingredient-visibility";

describe("ingredientVisibilityWhere", () => {
  it("limits catalog queries to shared and owned non-log ingredients", () => {
    expect(ingredientVisibilityWhere("user-1")).toEqual({
      logOnly: false,
      OR: [{ userId: null }, { userId: "user-1" }],
    });
  });
});

describe("assertCatalogIngredients", () => {
  it("accepts repeated shared and owned catalog ingredient IDs", async () => {
    const findMany = vi.fn().mockResolvedValue([{ id: "shared" }, { id: "owned" }]);
    const tx = { ingredient: { findMany } } as unknown as Prisma.TransactionClient;
    await expect(assertCatalogIngredients(tx, "owner", ["shared", "owned", "shared"])).resolves.toBeUndefined();
    expect(findMany).toHaveBeenCalledWith({
      where: { id: { in: ["shared", "owned"] }, logOnly: false, OR: [{ userId: null }, { userId: "owner" }] },
      select: { id: true },
    });
  });
});
