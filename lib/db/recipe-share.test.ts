import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createRecipeShare,
  getActiveRecipeShare,
  resolveRecipeShare,
  revokeRecipeShare,
} from "./recipe-share";

type RecipeRow = { id: string; userId: string; archivedAt: Date | null };
type ShareRow = {
  id: string;
  recipeId: string;
  token: string;
  revokedAt: Date | null;
  createdAt: Date;
  createdByUserId: string;
};

// In-memory stand-in for the few prisma calls the module makes. It honours the `where` clauses
// it is given (recipe id / owner / revoked), so a missing ownership filter fails a test.
const db = vi.hoisted(() => ({
  recipes: [] as RecipeRow[],
  shares: [] as ShareRow[],
  counter: 0,
}));

vi.mock("./index", () => {
  type ShareWhere = {
    recipeId?: string;
    revokedAt?: null;
    recipe?: { userId?: string };
  };

  const matches = (row: ShareRow, where: ShareWhere) => {
    if (where.recipeId !== undefined && row.recipeId !== where.recipeId) return false;
    if (where.revokedAt === null && row.revokedAt !== null) return false;
    if (where.recipe?.userId !== undefined) {
      const recipe = db.recipes.find((r) => r.id === row.recipeId);
      if (recipe?.userId !== where.recipe.userId) return false;
    }
    return true;
  };

  return {
    prisma: {
      recipe: {
        findFirst: async ({ where }: { where: { id: string; userId: string } }) =>
          db.recipes.find((r) => r.id === where.id && r.userId === where.userId) ?? null,
      },
      recipeShare: {
        findUnique: async ({ where }: { where: { token: string } }) => {
          const share = db.shares.find((s) => s.token === where.token);
          if (!share) return null;
          const recipe = db.recipes.find((r) => r.id === share.recipeId) ?? null;
          return { ...share, recipe };
        },
        findFirst: async ({ where }: { where: ShareWhere }) =>
          db.shares
            .filter((s) => matches(s, where))
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0] ?? null,
        create: async ({ data }: { data: Pick<ShareRow, "recipeId" | "token" | "createdByUserId"> }) => {
          db.counter += 1;
          const row: ShareRow = {
            id: `share-${db.counter}`,
            revokedAt: null,
            createdAt: new Date(2027, 0, 1, 12, 0, db.counter),
            ...data,
          };
          db.shares.push(row);
          return row;
        },
        updateMany: async ({
          where,
          data,
        }: {
          where: ShareWhere;
          data: { revokedAt: Date };
        }) => {
          const hits = db.shares.filter((s) => matches(s, where));
          hits.forEach((s) => {
            s.revokedAt = data.revokedAt;
          });
          return { count: hits.length };
        },
      },
    },
  };
});

const OWNER = "user-owner";
const OTHER = "user-other";
const BASE64URL_32_BYTES = /^[A-Za-z0-9_-]{43}$/;

beforeEach(() => {
  db.counter = 0;
  db.shares.length = 0;
  db.recipes.length = 0;
  db.recipes.push(
    { id: "recipe-1", userId: OWNER, archivedAt: null },
    { id: "recipe-archived", userId: OWNER, archivedAt: new Date("2026-12-01") },
  );
});

describe("createRecipeShare", () => {
  it("creates a link with an unguessable url-safe token", async () => {
    const result = await createRecipeShare(OWNER, "recipe-1");

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.token).toMatch(BASE64URL_32_BYTES);
  });

  it("gives every recipe link a different token", async () => {
    db.recipes.push({ id: "recipe-2", userId: OWNER, archivedAt: null });

    const first = await createRecipeShare(OWNER, "recipe-1");
    const second = await createRecipeShare(OWNER, "recipe-2");

    expect(first.ok && second.ok && first.token !== second.token).toBe(true);
  });

  it("returns the existing link instead of making another", async () => {
    const first = await createRecipeShare(OWNER, "recipe-1");
    const second = await createRecipeShare(OWNER, "recipe-1");

    expect(first.ok && second.ok && second.token === first.token).toBe(true);
    expect(db.shares).toHaveLength(1);
  });

  it("makes a new, different link after sharing was stopped", async () => {
    const first = await createRecipeShare(OWNER, "recipe-1");
    await revokeRecipeShare(OWNER, "recipe-1");
    const second = await createRecipeShare(OWNER, "recipe-1");

    expect(first.ok && second.ok && second.token !== first.token).toBe(true);
  });

  it("refuses someone else's recipe", async () => {
    const result = await createRecipeShare(OTHER, "recipe-1");

    expect(result).toEqual({ ok: false, error: "recipe_not_found" });
    expect(db.shares).toHaveLength(0);
  });

  it("refuses an unknown recipe", async () => {
    const result = await createRecipeShare(OWNER, "missing");

    expect(result).toEqual({ ok: false, error: "recipe_not_found" });
  });

  it("refuses to start sharing an archived recipe", async () => {
    const result = await createRecipeShare(OWNER, "recipe-archived");

    expect(result).toEqual({ ok: false, error: "recipe_archived" });
    expect(db.shares).toHaveLength(0);
  });

  it("keeps returning the link of a recipe that was archived after sharing", async () => {
    db.recipes.push({ id: "recipe-later-archived", userId: OWNER, archivedAt: null });
    const first = await createRecipeShare(OWNER, "recipe-later-archived");
    db.recipes.find((r) => r.id === "recipe-later-archived")!.archivedAt = new Date();

    const second = await createRecipeShare(OWNER, "recipe-later-archived");

    expect(first.ok && second.ok && second.token === first.token).toBe(true);
  });
});

describe("getActiveRecipeShare", () => {
  it("is null before the recipe is shared", async () => {
    expect(await getActiveRecipeShare(OWNER, "recipe-1")).toBeNull();
  });

  it("returns the current link to the owner", async () => {
    const created = await createRecipeShare(OWNER, "recipe-1");

    const active = await getActiveRecipeShare(OWNER, "recipe-1");

    expect(created.ok && active?.token === created.token).toBe(true);
  });

  it("hides the link from other users", async () => {
    await createRecipeShare(OWNER, "recipe-1");

    expect(await getActiveRecipeShare(OTHER, "recipe-1")).toBeNull();
  });

  it("is null once sharing was stopped", async () => {
    await createRecipeShare(OWNER, "recipe-1");
    await revokeRecipeShare(OWNER, "recipe-1");

    expect(await getActiveRecipeShare(OWNER, "recipe-1")).toBeNull();
  });
});

describe("revokeRecipeShare", () => {
  it("stops the link and reports it did", async () => {
    await createRecipeShare(OWNER, "recipe-1");

    expect(await revokeRecipeShare(OWNER, "recipe-1")).toBe(true);
    expect(db.shares.every((s) => s.revokedAt !== null)).toBe(true);
  });

  it("reports false when nothing was shared", async () => {
    expect(await revokeRecipeShare(OWNER, "recipe-1")).toBe(false);
  });

  it("cannot stop someone else's link", async () => {
    await createRecipeShare(OWNER, "recipe-1");

    expect(await revokeRecipeShare(OTHER, "recipe-1")).toBe(false);
    expect(await getActiveRecipeShare(OWNER, "recipe-1")).not.toBeNull();
  });
});

describe("resolveRecipeShare", () => {
  it("finds the recipe and its owner from a live token", async () => {
    const created = await createRecipeShare(OWNER, "recipe-1");
    if (!created.ok) throw new Error("setup failed");

    expect(await resolveRecipeShare(created.token)).toEqual({
      shareId: created.shareId,
      recipeId: "recipe-1",
      userId: OWNER,
    });
  });

  it("is null for an unknown token", async () => {
    expect(await resolveRecipeShare("nope")).toBeNull();
  });

  it("is null after sharing was stopped", async () => {
    const created = await createRecipeShare(OWNER, "recipe-1");
    if (!created.ok) throw new Error("setup failed");
    await revokeRecipeShare(OWNER, "recipe-1");

    expect(await resolveRecipeShare(created.token)).toBeNull();
  });

  it("still opens after the recipe was archived", async () => {
    const created = await createRecipeShare(OWNER, "recipe-1");
    if (!created.ok) throw new Error("setup failed");
    db.recipes.find((r) => r.id === "recipe-1")!.archivedAt = new Date();

    expect(await resolveRecipeShare(created.token)).not.toBeNull();
  });
});
