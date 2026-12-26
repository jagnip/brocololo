CREATE TABLE "log_extras_selections" (
    "id" TEXT NOT NULL,
    "family_member_id" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "preset_ids" TEXT[],

    CONSTRAINT "log_extras_selections_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "log_extras_selections_family_member_id_date_key" ON "log_extras_selections"("family_member_id", "date");

ALTER TABLE "log_extras_selections" ADD CONSTRAINT "log_extras_selections_family_member_id_fkey" FOREIGN KEY ("family_member_id") REFERENCES "family_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;
