ALTER TABLE "shopping_layout_presets" ADD COLUMN "owner_id" TEXT;

-- Copy every used legacy preset before changing any references. Stable ordering
-- makes collision suffixes deterministic, including names already suffixed.
DO $$
DECLARE
  usage_row RECORD;
  list_row RECORD;
  new_id TEXT;
  candidate TEXT;
  suffix INTEGER;
  owner_user TEXT;
  copied_ids TEXT[] := ARRAY[]::TEXT[];
BEGIN
  FOR usage_row IN
    SELECT DISTINCT p.id, p.name, u.user_id
    FROM shopping_layout_presets p
    JOIN (
      SELECT active_shopping_layout_preset_id AS preset_id, id AS user_id FROM users
      UNION
      SELECT sl.active_layout_preset_id, pl.user_id
      FROM shopping_lists sl JOIN plans pl ON pl.id = sl.plan_id
    ) u ON u.preset_id = p.id
    WHERE NOT p.is_built_in
    ORDER BY u.user_id, p.id
  LOOP
    candidate := btrim(usage_row.name);
    IF candidate = '' THEN candidate := 'Layout'; END IF;
    suffix := 1;
    WHILE lower(btrim(regexp_replace(candidate, '[[:space:]]+', ' ', 'g'))) = 'default'
      OR EXISTS (SELECT 1 FROM shopping_layout_presets p WHERE p.owner_id = usage_row.user_id
        AND lower(btrim(regexp_replace(p.name, '[[:space:]]+', ' ', 'g'))) = lower(btrim(regexp_replace(candidate, '[[:space:]]+', ' ', 'g'))))
    LOOP
      suffix := suffix + 1;
      candidate := btrim(usage_row.name) || ' ' || suffix;
    END LOOP;
    copied_ids := copied_ids || usage_row.id;
    new_id := 'migrated_' || md5(usage_row.id || ':' || usage_row.user_id);
    INSERT INTO shopping_layout_presets (id, name, is_built_in, owner_id)
      VALUES (new_id, candidate, false, usage_row.user_id);
    INSERT INTO shopping_layout_preset_categories (id, preset_id, ingredient_category_id, position)
      SELECT 'migrated_' || md5(c.id || ':' || usage_row.user_id), new_id, c.ingredient_category_id, c.position
      FROM shopping_layout_preset_categories c WHERE c.preset_id = usage_row.id;
    UPDATE users SET active_shopping_layout_preset_id = new_id
      WHERE id = usage_row.user_id AND active_shopping_layout_preset_id = usage_row.id;
    UPDATE shopping_lists SET active_layout_preset_id = new_id
      WHERE active_layout_preset_id = usage_row.id
      AND plan_id IN (SELECT id FROM plans WHERE user_id = usage_row.user_id);
  END LOOP;
  -- Never delete a layout nobody currently uses (e.g. Lidl). Hand each one to
  -- the earliest-created user, renaming on collision, so no data is lost.
  -- Legacy originals that were copied per person are now redundant.
  DELETE FROM shopping_layout_presets WHERE NOT is_built_in AND owner_id IS NULL AND id = ANY(copied_ids);
  SELECT id INTO owner_user FROM users ORDER BY created_at, id LIMIT 1;
  IF owner_user IS NOT NULL THEN
    FOR usage_row IN
      SELECT id, name FROM shopping_layout_presets WHERE NOT is_built_in AND owner_id IS NULL ORDER BY name, id
    LOOP
      candidate := btrim(usage_row.name);
      IF candidate = '' THEN candidate := 'Layout'; END IF;
      suffix := 1;
      WHILE lower(btrim(regexp_replace(candidate, '[[:space:]]+', ' ', 'g'))) = 'default'
        OR EXISTS (SELECT 1 FROM shopping_layout_presets p WHERE p.owner_id = owner_user
          AND lower(btrim(regexp_replace(p.name, '[[:space:]]+', ' ', 'g'))) = lower(btrim(regexp_replace(candidate, '[[:space:]]+', ' ', 'g'))))
      LOOP
        suffix := suffix + 1;
        candidate := btrim(usage_row.name) || ' ' || suffix;
      END LOOP;
      UPDATE shopping_layout_presets SET owner_id = owner_user, name = candidate WHERE id = usage_row.id;
    END LOOP;
  ELSE
    DELETE FROM shopping_layout_presets WHERE NOT is_built_in AND owner_id IS NULL;
  END IF;

  -- Existing duplicate saved lists must survive the new unique index.
  FOR list_row IN SELECT id, user_id, name FROM ingredient_lists ORDER BY created_at, id LOOP
    candidate := list_row.name;
    suffix := 1;
    WHILE EXISTS (SELECT 1 FROM ingredient_lists l WHERE l.user_id = list_row.user_id AND l.id <> list_row.id
      AND (l.created_at, l.id) < (SELECT created_at, id FROM ingredient_lists WHERE id = list_row.id)
      AND lower(btrim(regexp_replace(l.name, '[[:space:]]+', ' ', 'g'))) = lower(btrim(regexp_replace(candidate, '[[:space:]]+', ' ', 'g'))))
    LOOP
      suffix := suffix + 1;
      candidate := left(btrim(list_row.name), 60 - length(' ' || suffix)) || ' ' || suffix;
    END LOOP;
    UPDATE ingredient_lists SET name = candidate WHERE id = list_row.id AND name <> candidate;
  END LOOP;
END $$;

ALTER TABLE shopping_layout_presets ADD CONSTRAINT shopping_layout_presets_owner_fk
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE shopping_layout_presets ADD CONSTRAINT shopping_layout_presets_owner_check
  CHECK ((is_built_in AND owner_id IS NULL AND name = 'Default') OR
    (NOT is_built_in AND owner_id IS NOT NULL AND lower(btrim(regexp_replace(name, '[[:space:]]+', ' ', 'g'))) <> 'default'));
CREATE INDEX shopping_layout_presets_owner_id_idx ON shopping_layout_presets(owner_id);
CREATE UNIQUE INDEX shopping_layout_presets_owner_normalized_name_key ON shopping_layout_presets
  (owner_id, lower(btrim(regexp_replace(name, '[[:space:]]+', ' ', 'g')))) WHERE owner_id IS NOT NULL;
CREATE UNIQUE INDEX shopping_layout_presets_builtin_key ON shopping_layout_presets (is_built_in) WHERE is_built_in;
CREATE UNIQUE INDEX ingredient_lists_user_normalized_name_key ON ingredient_lists
  (user_id, lower(btrim(regexp_replace(name, '[[:space:]]+', ' ', 'g'))));

CREATE FUNCTION touch_ingredient_list_on_item_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP <> 'INSERT' THEN
    UPDATE ingredient_lists SET updated_at = clock_timestamp() WHERE id = OLD.list_id;
  END IF;
  IF TG_OP <> 'DELETE' AND (TG_OP = 'INSERT' OR NEW.list_id IS DISTINCT FROM OLD.list_id) THEN
    UPDATE ingredient_lists SET updated_at = clock_timestamp() WHERE id = NEW.list_id;
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER ingredient_list_items_touch_parent AFTER INSERT OR UPDATE OR DELETE ON ingredient_list_items
  FOR EACH ROW EXECUTE FUNCTION touch_ingredient_list_on_item_change();
