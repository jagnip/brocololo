CREATE TABLE "log_presets" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "log_presets_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "log_preset_ingredients" (
    "id" TEXT NOT NULL,
    "preset_id" TEXT NOT NULL,
    "ingredient_id" TEXT NOT NULL,
    "unit_id" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "log_preset_ingredients_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "log_preset_consumptions" (
    "id" TEXT NOT NULL,
    "log_id" TEXT NOT NULL,
    "family_member_id" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "preset_id" TEXT NOT NULL,
    "preset_revision" INTEGER NOT NULL,
    "count" INTEGER NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "snapshot" JSONB NOT NULL,

    CONSTRAINT "log_preset_consumptions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "log_presets_user_id_deleted_at_idx" ON "log_presets"("user_id", "deleted_at");
CREATE UNIQUE INDEX "log_preset_ingredients_preset_id_position_key" ON "log_preset_ingredients"("preset_id", "position");
CREATE INDEX "log_preset_ingredients_ingredient_id_idx" ON "log_preset_ingredients"("ingredient_id");
CREATE INDEX "log_preset_ingredients_unit_id_idx" ON "log_preset_ingredients"("unit_id");
CREATE UNIQUE INDEX "log_preset_consumptions_log_id_date_family_member_id_preset_id_preset_revision_key" ON "log_preset_consumptions"("log_id", "date", "family_member_id", "preset_id", "preset_revision");
CREATE INDEX "log_preset_consumptions_log_id_family_member_id_date_idx" ON "log_preset_consumptions"("log_id", "family_member_id", "date");

ALTER TABLE "log_presets" ADD CONSTRAINT "log_presets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "log_preset_ingredients" ADD CONSTRAINT "log_preset_ingredients_preset_id_fkey" FOREIGN KEY ("preset_id") REFERENCES "log_presets"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "log_preset_ingredients" ADD CONSTRAINT "log_preset_ingredients_ingredient_id_fkey" FOREIGN KEY ("ingredient_id") REFERENCES "ingredients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "log_preset_ingredients" ADD CONSTRAINT "log_preset_ingredients_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "log_preset_consumptions" ADD CONSTRAINT "log_preset_consumptions_log_id_fkey" FOREIGN KEY ("log_id") REFERENCES "logs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "log_preset_consumptions" ADD CONSTRAINT "log_preset_consumptions_family_member_id_fkey" FOREIGN KEY ("family_member_id") REFERENCES "family_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "log_preset_consumptions" ADD CONSTRAINT "log_preset_consumptions_preset_id_fkey" FOREIGN KEY ("preset_id") REFERENCES "log_presets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
