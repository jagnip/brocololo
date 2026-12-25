-- Standalone user-owned shopping items and explicit category applicability.
CREATE TYPE "CategoryApplicability" AS ENUM ('INGREDIENT', 'SHOPPING_ITEM');

ALTER TABLE "ingredient_categories"
ADD COLUMN "applicability" "CategoryApplicability"[] NOT NULL
DEFAULT ARRAY['INGREDIENT']::"CategoryApplicability"[];

-- These aisles are not valid recipe ingredients, but remain available to shopping items.
UPDATE "ingredient_categories"
SET "applicability" = ARRAY['SHOPPING_ITEM']::"CategoryApplicability"[]
WHERE "slug" IN ('kitchen-and-cleaning', 'personal-care-and-health');

UPDATE "ingredient_categories"
SET "applicability" = ARRAY['INGREDIENT', 'SHOPPING_ITEM']::"CategoryApplicability"[]
WHERE "slug" = 'others';

ALTER TABLE "ingredient_categories"
ADD CONSTRAINT "ingredient_categories_applicability_not_empty"
CHECK (cardinality("applicability") > 0);

CREATE TABLE "shopping_items" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "brand" TEXT,
    "descriptor" TEXT,
    "icon" TEXT,
    "supermarket_url" TEXT,
    "category_id" TEXT NOT NULL,
    "default_amount" DOUBLE PRECISION,
    "default_unit_id" TEXT,
    "additional_info" TEXT,
    "substitution_note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shopping_items_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "shopping_items_name_not_blank" CHECK (length(btrim("name")) > 0),
    CONSTRAINT "shopping_items_default_amount_nonnegative" CHECK (
      "default_amount" IS NULL OR "default_amount" >= 0
    )
);

CREATE INDEX "shopping_items_user_id_category_id_idx"
ON "shopping_items"("user_id", "category_id");

CREATE INDEX "shopping_items_default_unit_id_idx"
ON "shopping_items"("default_unit_id");

ALTER TABLE "shopping_items"
ADD CONSTRAINT "shopping_items_user_id_fkey"
FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "shopping_items"
ADD CONSTRAINT "shopping_items_category_id_fkey"
FOREIGN KEY ("category_id") REFERENCES "ingredient_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "shopping_items"
ADD CONSTRAINT "shopping_items_default_unit_id_fkey"
FOREIGN KEY ("default_unit_id") REFERENCES "units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
