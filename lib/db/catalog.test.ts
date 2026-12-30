import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { getCatalogPage } from "./catalog";

const databaseUrl = process.env.CATALOG_TEST_DATABASE_URL;
const client = new Client({ connectionString: databaseUrl });

vi.mock("@/lib/db", () => ({
  prisma: {
    $queryRaw: (query: { text: string; values: unknown[] }) =>
      client.query(query.text, query.values).then((result) => result.rows),
  },
}));

describe.skipIf(!databaseUrl)("catalog SQL", () => {
  beforeAll(async () => {
    await client.connect();
    await client.query(`
      CREATE TEMP TABLE ingredient_categories (id text, name text, slug text, sort_order integer);
      CREATE TEMP TABLE units (id text, name text);
      CREATE TEMP TABLE ingredients (id text, user_id text, name text, descriptor text, brand text, icon text, slug text, category_id text, log_only boolean, calories float8, fats float8, carbs float8, proteins float8);
      CREATE TEMP TABLE shopping_items (id text, user_id text, name text, descriptor text, brand text, icon text, category_id text, default_amount float8, default_unit_id text);
      INSERT INTO ingredient_categories VALUES ('a', 'First', 'first', 1), ('b', 'Second', 'second', 1), ('c', 'Third', 'third', 2);
      INSERT INTO ingredients SELECT 'i' || n, NULL, 'Item ' || lpad(n::text, 2, '0'), NULL, NULL, NULL, 'slug' || n, 'a', false, 1, 2, 3, 4 FROM generate_series(1, 25) n;
      INSERT INTO ingredients VALUES ('own', 'me', 'Shared name', 'special', NULL, NULL, 'own', 'a', false, 1, 2, 3, 4), ('hidden', 'other', 'Hidden', NULL, NULL, NULL, 'hidden', 'a', false, 1, 2, 3, 4), ('log', 'me', 'Log', NULL, NULL, NULL, 'log', 'a', true, 1, 2, 3, 4), ('uncategorized', 'me', 'Uncategorized', NULL, NULL, NULL, 'uncategorized', NULL, false, 1, 2, 3, 4);
      INSERT INTO shopping_items VALUES ('s1', NULL, 'Shared name', NULL, 'special', NULL, 'a', 2, NULL), ('s2', 'me', 'Next', NULL, NULL, NULL, 'b', NULL, NULL), ('s3', 'other', 'Hidden', NULL, NULL, NULL, 'c', NULL, NULL), ('s4', NULL, '100% real', NULL, NULL, NULL, 'c', NULL, NULL);
    `);
  });

  afterAll(async () => { await client.end(); });

  it("paginates both types without gaps and counts all visible filtered rows", async () => {
    const first = await getCatalogPage({ userId: "me" });
    expect(first.items).toHaveLength(25);
    expect(first.counts).toEqual({ a: 27, b: 1, c: 1 });
    expect(first.nextCursor).not.toBeNull();
    const second = await getCatalogPage({ userId: "me", cursor: first.nextCursor! });
    expect(second.items.map((row) => row.id)).toEqual(["own", "s1", "s2", "s4"]);
    expect(second.counts).toEqual(first.counts);
    expect(second.nextCursor).toBeNull();
  });

  it("applies search and category to both types and treats LIKE metacharacters literally", async () => {
    const filtered = await getCatalogPage({ userId: "me", q: " special ", categorySlug: " first " });
    expect(filtered.items.map((row) => row.id)).toEqual(["own", "s1"]);
    expect(filtered.counts).toEqual({ a: 2 });
    const literal = await getCatalogPage({ userId: "me", q: "%" });
    expect(literal.items.map((row) => row.id)).toEqual(["s4"]);
    expect(literal.counts).toEqual({ c: 1 });
  });
});
