-- Preserve a source reference for user-owned shopping items while keeping the
-- grocery row's display fields as an editable snapshot.
ALTER TABLE "shopping_list_items"
ADD COLUMN "shopping_item_id" TEXT;

ALTER TABLE "shopping_list_items"
ADD CONSTRAINT "shopping_list_items_at_most_one_source"
CHECK (num_nonnulls("grocery_ingredient_id", "shopping_item_id") <= 1);

CREATE INDEX "shopping_list_items_shopping_item_id_idx"
ON "shopping_list_items"("shopping_item_id");

ALTER TABLE "shopping_list_items"
ADD CONSTRAINT "shopping_list_items_shopping_item_id_fkey"
FOREIGN KEY ("shopping_item_id") REFERENCES "shopping_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Saved lists can contain either an ingredient or a shopping item, but not a
-- source-less row and not both sources. Partial unique indexes preserve
-- idempotent adds for each source type.
DROP INDEX "ingredient_list_items_list_id_ingredient_id_key";

ALTER TABLE "ingredient_list_items"
ALTER COLUMN "ingredient_id" DROP NOT NULL,
ADD COLUMN "shopping_item_id" TEXT,
ADD CONSTRAINT "ingredient_list_items_exactly_one_source"
CHECK (num_nonnulls("ingredient_id", "shopping_item_id") = 1);

ALTER TABLE "ingredient_list_items"
DROP CONSTRAINT "ingredient_list_items_ingredient_id_fkey",
ADD CONSTRAINT "ingredient_list_items_ingredient_id_fkey"
FOREIGN KEY ("ingredient_id") REFERENCES "ingredients"("id") ON DELETE SET NULL ON UPDATE CASCADE,
ADD CONSTRAINT "ingredient_list_items_shopping_item_id_fkey"
FOREIGN KEY ("shopping_item_id") REFERENCES "shopping_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "ingredient_list_items_list_id_ingredient_id_key"
ON "ingredient_list_items"("list_id", "ingredient_id")
WHERE "ingredient_id" IS NOT NULL;

CREATE UNIQUE INDEX "ingredient_list_items_list_id_shopping_item_id_key"
ON "ingredient_list_items"("list_id", "shopping_item_id")
WHERE "shopping_item_id" IS NOT NULL;

CREATE INDEX "ingredient_list_items_shopping_item_id_idx"
ON "ingredient_list_items"("shopping_item_id");
