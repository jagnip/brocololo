import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Client } from "pg";
import { describe, expect, it } from "vitest";

const enabled = process.env.RUN_POSTGRES_INTEGRATION === "1" && process.env.POSTGRES_INTEGRATION_DISPOSABLE === "1";

describe.skipIf(!enabled)("grocery layout migration (disposable PostgreSQL only)", () => {
  it("copies used layouts per owner, resolves name collisions and maintains list timestamps", async () => {
    if (!process.env.DATABASE_URL) throw new Error("Disposable DATABASE_URL is required");
    const client = new Client({ connectionString: process.env.DATABASE_URL });
    const schema = `migration_test_${randomUUID().replaceAll("-", "")}`;
    await client.connect();
    try {
      await client.query("BEGIN");
      await client.query(`CREATE SCHEMA "${schema}"`);
      await client.query(`SET LOCAL search_path TO "${schema}"`);
      await client.query(`
        CREATE TABLE users (id text PRIMARY KEY, active_shopping_layout_preset_id text, created_at timestamp NOT NULL DEFAULT now());
        CREATE TABLE shopping_layout_presets (id text PRIMARY KEY, name text NOT NULL, is_built_in boolean NOT NULL);
        CREATE TABLE shopping_layout_preset_categories (id text PRIMARY KEY, preset_id text NOT NULL, ingredient_category_id text NOT NULL, position integer NOT NULL);
        CREATE TABLE plans (id text PRIMARY KEY, user_id text NOT NULL);
        CREATE TABLE shopping_lists (id text PRIMARY KEY, plan_id text NOT NULL, active_layout_preset_id text);
        CREATE TABLE ingredient_lists (id text PRIMARY KEY, user_id text NOT NULL, name text NOT NULL, created_at timestamp NOT NULL, updated_at timestamp NOT NULL);
        CREATE TABLE ingredient_list_items (id text PRIMARY KEY, list_id text NOT NULL, position integer NOT NULL DEFAULT 0);
        INSERT INTO users VALUES ('a', 'one', '2020-01-01'), ('b', 'one', '2020-01-02');
        INSERT INTO shopping_layout_presets VALUES ('default', 'Default', true), ('one', 'Shop', false), ('two', ' shop ', false), ('unused', 'Unused', false);
        INSERT INTO shopping_layout_preset_categories VALUES ('cat', 'one', 'category', 0);
        INSERT INTO plans VALUES ('pa', 'a'), ('pb', 'b');
        INSERT INTO shopping_lists VALUES ('la', 'pa', 'two'), ('lb', 'pb', 'one');
        INSERT INTO ingredient_lists VALUES ('l1', 'a', 'Weekly', '2020-01-01', '2020-01-01'), ('l2', 'a', ' weekly ', '2020-01-02', '2020-01-01');
      `);
      const sql = await readFile(new URL("./migrations/20261230120000_grocery_layout_ownership/migration.sql", import.meta.url), "utf8");
      await client.query(sql);
      const layouts = await client.query("SELECT id, owner_id, name FROM shopping_layout_presets WHERE NOT is_built_in ORDER BY owner_id, lower(name)");
      expect(layouts.rows.map(({ owner_id, name }) => ({ owner_id, name }))).toEqual([
        { owner_id: "a", name: "Shop" }, { owner_id: "a", name: "shop 2" }, { owner_id: "a", name: "Unused" }, { owner_id: "b", name: "Shop" },
      ]);
      const users = await client.query("SELECT id, active_shopping_layout_preset_id FROM users ORDER BY id");
      expect(users.rows[0].active_shopping_layout_preset_id).toBe(layouts.rows[0].id);
      expect(users.rows[1].active_shopping_layout_preset_id).toBe(layouts.rows[3].id);
      expect((await client.query("SELECT active_layout_preset_id FROM shopping_lists ORDER BY id")).rows.map((row) => row.active_layout_preset_id)).toEqual([layouts.rows[1].id, layouts.rows[3].id]);
      expect((await client.query("SELECT preset_id, ingredient_category_id FROM shopping_layout_preset_categories WHERE preset_id = $1", [layouts.rows[3].id])).rows).toEqual([{ preset_id: layouts.rows[3].id, ingredient_category_id: "category" }]);
      expect((await client.query("SELECT name FROM ingredient_lists ORDER BY id")).rows.map((row) => row.name)).toEqual(["Weekly", "weekly 2"]);
      await client.query("SAVEPOINT duplicate");
      await expect(client.query("INSERT INTO shopping_layout_presets VALUES ('duplicate', ' SHOP ', false, 'a')")).rejects.toThrow();
      await client.query("ROLLBACK TO SAVEPOINT duplicate");
      await client.query("SAVEPOINT reserved");
      await expect(client.query("INSERT INTO shopping_layout_presets VALUES ('reserved', ' default ', false, 'a')")).rejects.toThrow();
      await client.query("ROLLBACK TO SAVEPOINT reserved");
      await client.query("SAVEPOINT list_duplicate");
      await expect(client.query("INSERT INTO ingredient_lists VALUES ('l3', 'a', ' WEEKLY ', now(), now())")).rejects.toThrow();
      await client.query("ROLLBACK TO SAVEPOINT list_duplicate");
      await client.query("INSERT INTO ingredient_list_items (id, list_id) VALUES ('item', 'l1')");
      const afterAdd = (await client.query("SELECT updated_at FROM ingredient_lists WHERE id = 'l1'")).rows[0].updated_at;
      expect(afterAdd.getTime()).toBeGreaterThan(new Date("2020-01-01").getTime());
      await client.query("UPDATE ingredient_lists SET updated_at = '2020-01-01' WHERE id = 'l1'");
      await client.query("DELETE FROM ingredient_list_items WHERE id = 'item'");
      expect((await client.query("SELECT updated_at FROM ingredient_lists WHERE id = 'l1'")).rows[0].updated_at.getTime()).toBeGreaterThan(new Date("2020-01-01").getTime());
    } finally {
      await client.query("ROLLBACK");
      await client.end();
    }
  });
});
