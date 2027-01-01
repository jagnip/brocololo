-- CreateTable
CREATE TABLE "recipe_shares" (
    "id" TEXT NOT NULL,
    "recipe_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_user_id" TEXT NOT NULL,

    CONSTRAINT "recipe_shares_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "recipe_shares_token_key" ON "recipe_shares"("token");

-- CreateIndex
CREATE INDEX "recipe_shares_recipe_id_idx" ON "recipe_shares"("recipe_id");

-- AddForeignKey
ALTER TABLE "recipe_shares" ADD CONSTRAINT "recipe_shares_recipe_id_fkey" FOREIGN KEY ("recipe_id") REFERENCES "recipes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recipe_shares" ADD CONSTRAINT "recipe_shares_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
