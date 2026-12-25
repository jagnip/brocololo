-- Logs retain their existing IDs and plan associations, but are owned directly by
-- users so recorded intake remains accessible after a plan is deleted.
ALTER TABLE "logs" ADD COLUMN "user_id" TEXT;

UPDATE "logs" AS l
SET "user_id" = p."user_id"
FROM "plans" AS p
WHERE p."id" = l."plan_id";

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "logs" WHERE "user_id" IS NULL) THEN
    RAISE EXCEPTION 'Cannot backfill logs.user_id from plans';
  END IF;
END $$;

ALTER TABLE "logs" ALTER COLUMN "user_id" SET NOT NULL;
ALTER TABLE "logs" ADD COLUMN "is_primary_journal" BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX "logs_user_id_idx" ON "logs"("user_id");

ALTER TABLE "logs" DROP CONSTRAINT "logs_plan_id_fkey";
ALTER TABLE "logs" ALTER COLUMN "plan_id" DROP NOT NULL;
ALTER TABLE "logs"
  ADD CONSTRAINT "logs_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "logs"
  ADD CONSTRAINT "logs_plan_id_fkey"
  FOREIGN KEY ("plan_id") REFERENCES "plans"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Prisma cannot express this partial unique constraint. It guarantees one lazy,
-- planless journal per user while allowing detached historical plan logs.
CREATE UNIQUE INDEX "logs_one_primary_journal_per_user_idx"
  ON "logs"("user_id")
  WHERE "is_primary_journal" = true;

ALTER TABLE "logs"
  ADD CONSTRAINT "logs_primary_journal_has_no_plan"
  CHECK ("is_primary_journal" = false OR "plan_id" IS NULL);
