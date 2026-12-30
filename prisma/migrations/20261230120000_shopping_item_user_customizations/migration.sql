CREATE TABLE "shopping_item_user_customizations" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "shopping_item_id" TEXT NOT NULL,
  "supermarket_url" TEXT,
  "additional_info" TEXT,
  "substitution_note" TEXT,
  CONSTRAINT "shopping_item_user_customizations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "shopping_item_user_customizations_user_id_shopping_item_id_key"
ON "shopping_item_user_customizations"("user_id", "shopping_item_id");
CREATE INDEX "shopping_item_user_customizations_shopping_item_id_idx"
ON "shopping_item_user_customizations"("shopping_item_id");
ALTER TABLE "shopping_item_user_customizations" ADD CONSTRAINT "shopping_item_user_customizations_user_id_fkey"
FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "shopping_item_user_customizations" ADD CONSTRAINT "shopping_item_user_customizations_shopping_item_id_fkey"
FOREIGN KEY ("shopping_item_id") REFERENCES "shopping_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
