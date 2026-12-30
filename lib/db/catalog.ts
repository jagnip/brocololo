import { Prisma } from "@/src/generated/client";
import { prisma } from "@/lib/db";

type CatalogRow = {
  kind: "ingredient" | "shoppingItem";
  id: string;
  userId: string | null;
  name: string;
  descriptor: string | null;
  brand: string | null;
  icon: string | null;
  slug: string | null;
  categoryId: string;
  categoryName: string;
  categoryOrder: number;
  calories: number | null;
  fats: number | null;
  carbs: number | null;
  proteins: number | null;
  defaultAmount: number | null;
  defaultUnit: string | null;
};

type CatalogCursor = Pick<CatalogRow, "categoryOrder" | "categoryId" | "name" | "kind" | "id">;

export async function getCatalogPage({ userId, q, categorySlug, cursor }: {
  userId: string;
  q?: string;
  categorySlug?: string;
  cursor?: CatalogCursor;
}) {
  const search = q?.trim() ?? "";
  const category = categorySlug?.trim() ?? "";
  // Escape LIKE metacharacters so searching for them behaves like Prisma's contains.
  const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
  const rows = Prisma.sql`
    SELECT 'ingredient'::text AS kind, i.id, i.user_id AS "userId", i.name,
      i.descriptor, i.brand, i.icon, i.slug, c.id AS "categoryId",
      c.name AS "categoryName", c.sort_order AS "categoryOrder",
      i.calories, i.fats, i.carbs, i.proteins,
      NULL::double precision AS "defaultAmount", NULL::text AS "defaultUnit"
    FROM ingredients i JOIN ingredient_categories c ON c.id = i.category_id
    WHERE NOT i.log_only AND (i.user_id IS NULL OR i.user_id = ${userId})
      AND (${category} = '' OR c.slug = ${category})
      AND (${search} = '' OR i.name ILIKE ${pattern} OR i.descriptor ILIKE ${pattern} OR i.brand ILIKE ${pattern})
    UNION ALL
    SELECT 'shoppingItem'::text, s.id, s.user_id, s.name, s.descriptor, s.brand,
      s.icon, NULL::text, c.id, c.name, c.sort_order,
      NULL::double precision, NULL::double precision, NULL::double precision, NULL::double precision,
      s.default_amount, u.name
    FROM shopping_items s JOIN ingredient_categories c ON c.id = s.category_id
    LEFT JOIN units u ON u.id = s.default_unit_id
    WHERE (s.user_id IS NULL OR s.user_id = ${userId})
      AND (${category} = '' OR c.slug = ${category})
      AND (${search} = '' OR s.name ILIKE ${pattern} OR s.descriptor ILIKE ${pattern} OR s.brand ILIKE ${pattern})`;
  const [items, counts] = await Promise.all([
    prisma.$queryRaw<CatalogRow[]>(Prisma.sql`
      SELECT * FROM (${rows}) catalog
      ${cursor ? Prisma.sql`WHERE ("categoryOrder", "categoryId", name, kind, id) > (${cursor.categoryOrder}, ${cursor.categoryId}, ${cursor.name}, ${cursor.kind}, ${cursor.id})` : Prisma.empty}
      ORDER BY "categoryOrder", "categoryId", name, kind, id LIMIT 26`),
    prisma.$queryRaw<Array<{ categoryId: string; count: bigint }>>(Prisma.sql`
      SELECT "categoryId", count(*) AS count FROM (${rows}) catalog GROUP BY "categoryId"`),
  ]);
  const page = items.slice(0, 25);
  const last = page.at(-1);
  return {
    items: page,
    counts: Object.fromEntries(counts.map((row) => [row.categoryId, Number(row.count)])),
    nextCursor: items.length > 25 && last ? {
      categoryOrder: last.categoryOrder, categoryId: last.categoryId,
      name: last.name, kind: last.kind, id: last.id,
    } : null,
  };
}

export type CatalogPageData = Awaited<ReturnType<typeof getCatalogPage>>;
export type CatalogItem = CatalogPageData["items"][number];
