ALTER TABLE "log_entry_recipes" ADD COLUMN "custom_name" TEXT;

UPDATE "log_entry_recipes" AS entry_recipe
SET "custom_name" = slot."custom_name"
FROM "plan_slots" AS slot
WHERE entry_recipe."plan_slot_id" = slot."id"
  AND entry_recipe."source_recipe_id" IS NULL
  AND slot."custom_name" IS NOT NULL;
