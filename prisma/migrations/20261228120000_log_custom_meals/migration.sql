CREATE TYPE "LogEntryRecipeKind" AS ENUM ('RECIPE', 'CUSTOM');

ALTER TABLE "log_entry_recipes"
  ADD COLUMN "kind" "LogEntryRecipeKind" NOT NULL DEFAULT 'RECIPE';

-- Older planned meals can still carry their name only on the linked slot.
UPDATE "log_entry_recipes" AS meal
SET "custom_name" = slot."custom_name"
FROM "plan_slots" AS slot
WHERE meal."plan_slot_id" = slot."id"
  AND meal."source_recipe_id" IS NULL
  AND meal."custom_name" IS NULL
  AND slot."custom_name" IS NOT NULL;

-- A null source alone can also mean a deleted recipe. Only a preserved name
-- establishes that an existing row was a custom meal.
UPDATE "log_entry_recipes"
SET "kind" = 'CUSTOM'
WHERE "source_recipe_id" IS NULL AND "custom_name" IS NOT NULL;

ALTER TABLE "ingredients"
  ADD COLUMN "log_only" BOOLEAN NOT NULL DEFAULT false,
  ALTER COLUMN "category_id" DROP NOT NULL;

-- One-off ingredients may share a name or slug with their copies and catalog items.
DROP INDEX "ingredients_slug_private_unique";
CREATE UNIQUE INDEX "ingredients_slug_private_unique"
ON "ingredients" ("user_id", "slug")
WHERE "user_id" IS NOT NULL AND NOT "log_only";

-- Put the previously synthetic custom meal before existing meals.
UPDATE "log_entry_recipes" AS meal
SET "position" = meal."position" + 1
WHERE EXISTS (
  SELECT 1 FROM "log_ingredients" AS ingredient
  WHERE ingredient."entry_id" = meal."entry_id"
    AND ingredient."entry_recipe_id" IS NULL
);

INSERT INTO "log_entry_recipes" ("id", "entry_id", "kind", "position")
SELECT gen_random_uuid()::text, "entry_id", 'CUSTOM', 0
FROM "log_ingredients"
WHERE "entry_recipe_id" IS NULL
GROUP BY "entry_id";

UPDATE "log_ingredients" AS ingredient
SET "entry_recipe_id" = meal."id"
FROM "log_entry_recipes" AS meal
WHERE ingredient."entry_recipe_id" IS NULL
  AND meal."entry_id" = ingredient."entry_id"
  AND meal."kind" = 'CUSTOM'
  AND meal."position" = 0;

ALTER TABLE "log_ingredients" DROP CONSTRAINT "log_ingredients_entry_recipe_id_fkey";
ALTER TABLE "log_ingredients" ALTER COLUMN "entry_recipe_id" SET NOT NULL;
ALTER TABLE "log_ingredients" ADD CONSTRAINT "log_ingredients_entry_recipe_id_fkey"
  FOREIGN KEY ("entry_recipe_id") REFERENCES "log_entry_recipes"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "units" ("id", "name") VALUES (gen_random_uuid()::text, 'g')
ON CONFLICT ("name") DO NOTHING;
INSERT INTO "units" ("id", "name") VALUES (gen_random_uuid()::text, 'ml')
ON CONFLICT ("name") DO NOTHING;
