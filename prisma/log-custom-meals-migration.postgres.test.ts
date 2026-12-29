import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Client } from "pg";
import { describe, expect, it } from "vitest";

const enabled = process.env.RUN_POSTGRES_INTEGRATION === "1" && process.env.POSTGRES_INTEGRATION_DISPOSABLE === "1";

describe.skipIf(!enabled)("custom meals migration (disposable PostgreSQL only)", () => {
  it("preserves existing meals and wraps loose ingredients with cascading ownership", async () => {
    if (!process.env.DATABASE_URL) throw new Error("Disposable DATABASE_URL is required");
    const client = new Client({ connectionString: process.env.DATABASE_URL });
    const schema = `migration_test_${randomUUID().replaceAll("-", "")}`;
    await client.connect();
    try {
      await client.query("BEGIN");
      await client.query(`CREATE SCHEMA "${schema}"`);
      await client.query(`SET LOCAL search_path TO "${schema}"`);
      await client.query(`
        CREATE TABLE log_entry_recipes (
          id text PRIMARY KEY, entry_id text NOT NULL, source_recipe_id text,
          custom_name text, position integer NOT NULL DEFAULT 0, plan_slot_id text
        );
        CREATE TABLE plan_slots (id text PRIMARY KEY, custom_name text);
        CREATE TABLE log_ingredients (
          id text PRIMARY KEY, entry_id text NOT NULL, entry_recipe_id text,
          CONSTRAINT log_ingredients_entry_recipe_id_fkey FOREIGN KEY (entry_recipe_id)
            REFERENCES log_entry_recipes(id) ON DELETE SET NULL ON UPDATE CASCADE
        );
        CREATE TABLE ingredients (id text PRIMARY KEY, category_id text NOT NULL, user_id text, slug text NOT NULL);
        CREATE UNIQUE INDEX ingredients_slug_private_unique ON ingredients (user_id, slug) WHERE user_id IS NOT NULL;
        CREATE TABLE units (id text PRIMARY KEY, name text NOT NULL UNIQUE);
        INSERT INTO units VALUES ('existing-ml', 'ml');
        INSERT INTO ingredients VALUES ('catalog', 'category', 'user', 'snack');
        INSERT INTO plan_slots VALUES ('slot', 'Legacy planned meal');
        INSERT INTO log_entry_recipes VALUES
          ('recipe', 'entry', 'source', NULL, 0, NULL),
          ('custom', 'entry', NULL, 'Planned meal', 1, NULL),
          ('removed', 'other', NULL, NULL, 0, NULL),
          ('legacy', 'other', NULL, NULL, 1, 'slot');
        INSERT INTO log_ingredients VALUES
          ('loose-1', 'entry', NULL), ('loose-2', 'entry', NULL),
          ('attached', 'entry', 'recipe');
      `);
      const sql = await readFile(new URL("./migrations/20261228120000_log_custom_meals/migration.sql", import.meta.url), "utf8");
      await client.query(sql);

      const meals = await client.query('SELECT id, entry_id, kind, position FROM log_entry_recipes ORDER BY entry_id, position');
      expect(meals.rows).toEqual([
        { id: expect.any(String), entry_id: "entry", kind: "CUSTOM", position: 0 },
        { id: "recipe", entry_id: "entry", kind: "RECIPE", position: 1 },
        { id: "custom", entry_id: "entry", kind: "CUSTOM", position: 2 },
        { id: "removed", entry_id: "other", kind: "RECIPE", position: 0 },
        { id: "legacy", entry_id: "other", kind: "CUSTOM", position: 1 },
      ]);
      expect((await client.query("SELECT custom_name FROM log_entry_recipes WHERE id = 'legacy'")).rows[0].custom_name).toBe("Legacy planned meal");
      const wrapperId = meals.rows[0].id;
      const rows = await client.query('SELECT id, entry_recipe_id FROM log_ingredients ORDER BY id');
      expect(rows.rows).toEqual([
        { id: "attached", entry_recipe_id: "recipe" },
        { id: "loose-1", entry_recipe_id: wrapperId },
        { id: "loose-2", entry_recipe_id: wrapperId },
      ]);
      expect((await client.query('SELECT id, name FROM units ORDER BY name')).rows).toEqual([
        { id: expect.any(String), name: "g" }, { id: "existing-ml", name: "ml" },
      ]);
      await client.query("INSERT INTO ingredients (id, category_id, user_id, slug, log_only) VALUES ('one-off', NULL, 'user', 'snack', true), ('copy', NULL, 'user', 'snack', true)");
      await client.query("SAVEPOINT duplicate_catalog");
      await expect(client.query("INSERT INTO ingredients (id, category_id, user_id, slug) VALUES ('duplicate', 'category', 'user', 'snack')")).rejects.toThrow();
      await client.query("ROLLBACK TO SAVEPOINT duplicate_catalog");
      expect((await client.query("SELECT log_only FROM ingredients WHERE id = 'catalog'")).rows[0].log_only).toBe(false);
      await client.query("DELETE FROM log_entry_recipes WHERE id = $1", [wrapperId]);
      expect((await client.query("SELECT id FROM log_ingredients")).rows).toEqual([{ id: "attached" }]);
      await expect(client.query("INSERT INTO log_ingredients (id, entry_id) VALUES ('invalid', 'entry')")).rejects.toThrow();
    } finally {
      await client.query("ROLLBACK");
      await client.end();
    }
  });
});
