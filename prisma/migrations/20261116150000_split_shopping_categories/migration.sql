BEGIN;

-- Keep snapshots and subsequent position updates consistent with application writes.
LOCK TABLE ingredient_categories, shopping_layout_presets,
  shopping_layout_preset_categories, shopping_items, shopping_list_items
  IN SHARE ROW EXCLUSIVE MODE;

CREATE TEMP TABLE split_category_order ON COMMIT DROP AS
SELECT id, row_number() OVER (ORDER BY sort_order, id) AS ordinal
FROM ingredient_categories;

CREATE TEMP TABLE split_layout_order ON COMMIT DROP AS
SELECT id, preset_id, ingredient_category_id,
  row_number() OVER (PARTITION BY preset_id ORDER BY position, id) AS ordinal
FROM shopping_layout_preset_categories;

-- Seeds may not have run on a fresh database. Conflict updates retain existing IDs.
INSERT INTO ingredient_categories (id, name, slug, sort_order, applicability)
SELECT seed.id, seed.name, seed.slug,
  (SELECT COALESCE(max(sort_order)::bigint, -1) FROM ingredient_categories) + seed.sort_offset,
  ARRAY['SHOPPING_ITEM']::"CategoryApplicability"[]
FROM (VALUES
  ('shopping-category-kitchen-supplies', 'Kitchen Supplies', 'kitchen-and-cleaning', 1),
  ('shopping-category-personal-care', 'Personal Care', 'personal-care-and-health', 2)
) AS seed(id, name, slug, sort_offset)
ON CONFLICT (slug) DO UPDATE
SET name = EXCLUDED.name, applicability = EXCLUDED.applicability;

-- Include newly created parents after all original categories, in a stable order.
INSERT INTO split_category_order (id, ordinal)
SELECT category.id,
  (SELECT count(*) FROM split_category_order)
    + row_number() OVER (ORDER BY category.sort_order, category.id)
FROM ingredient_categories AS category
WHERE NOT EXISTS (SELECT 1 FROM split_category_order AS old WHERE old.id = category.id);

CREATE TEMP TABLE split_new_categories ON COMMIT DROP AS
SELECT * FROM (VALUES
  ('shopping-category-cleaning-supplies', 'Cleaning Supplies', 'cleaning-supplies', 'kitchen-and-cleaning', 1),
  ('shopping-category-laundry', 'Laundry', 'laundry', 'kitchen-and-cleaning', 2),
  ('shopping-category-health', 'Health', 'health', 'personal-care-and-health', 1)
) AS seed(id, name, slug, parent_slug, sibling_order);

INSERT INTO ingredient_categories (id, name, slug, applicability)
SELECT id, name, slug, ARRAY['SHOPPING_ITEM']::"CategoryApplicability"[]
FROM split_new_categories
ON CONFLICT (slug) DO UPDATE
SET name = EXCLUDED.name, applicability = EXCLUDED.applicability;

WITH ordered AS (
  SELECT id, ordinal AS anchor, 0 AS sibling_order FROM split_category_order
  UNION ALL
  SELECT category.id, parent_order.ordinal, seed.sibling_order
  FROM split_new_categories AS seed
  JOIN ingredient_categories AS category ON category.slug = seed.slug
  JOIN ingredient_categories AS parent ON parent.slug = seed.parent_slug
  JOIN split_category_order AS parent_order ON parent_order.id = parent.id
  WHERE NOT EXISTS (SELECT 1 FROM split_category_order AS old WHERE old.id = category.id)
), ranked AS (
  SELECT id, row_number() OVER (ORDER BY anchor, sibling_order, id) - 1 AS position
  FROM ordered
)
UPDATE ingredient_categories AS category
SET sort_order = ranked.position
FROM ranked
WHERE category.id = ranked.id AND category.sort_order IS DISTINCT FROM ranked.position;

-- Existing layout rows are updated in place, including custom and built-in layouts.
-- If a parent is absent, append its new children in their global category order.
CREATE TEMP TABLE split_layout_positions ON COMMIT DROP AS
WITH ordered AS (
  SELECT id, preset_id, ingredient_category_id, ordinal AS anchor,
    0 AS sibling_order, 0 AS fallback_order
  FROM split_layout_order
  UNION ALL
  SELECT 'split-shopping-layout-' || md5(json_build_array(preset.id, category.id)::text),
    preset.id, category.id,
    COALESCE(parent_order.ordinal,
      (SELECT COALESCE(max(old.ordinal), 0) + 1
       FROM split_layout_order AS old WHERE old.preset_id = preset.id)),
    seed.sibling_order,
    CASE WHEN parent_order.id IS NULL THEN category.sort_order ELSE 0 END
  FROM shopping_layout_presets AS preset
  CROSS JOIN split_new_categories AS seed
  JOIN ingredient_categories AS category ON category.slug = seed.slug
  JOIN ingredient_categories AS parent ON parent.slug = seed.parent_slug
  LEFT JOIN split_layout_order AS parent_order
    ON parent_order.preset_id = preset.id AND parent_order.ingredient_category_id = parent.id
  WHERE NOT EXISTS (
    SELECT 1 FROM split_layout_order AS old
    WHERE old.preset_id = preset.id AND old.ingredient_category_id = category.id
  )
)
SELECT id, preset_id, ingredient_category_id,
  row_number() OVER (
    PARTITION BY preset_id ORDER BY anchor, fallback_order, sibling_order, id
  ) - 1 AS position
FROM ordered;

UPDATE shopping_layout_preset_categories AS layout
SET position = ranked.position
FROM split_layout_positions AS ranked
WHERE layout.id = ranked.id AND layout.position IS DISTINCT FROM ranked.position;

INSERT INTO shopping_layout_preset_categories (id, preset_id, ingredient_category_id, position)
SELECT ranked.id, ranked.preset_id, ranked.ingredient_category_id, ranked.position
FROM split_layout_positions AS ranked
WHERE NOT EXISTS (SELECT 1 FROM split_layout_order AS old WHERE old.id = ranked.id);

-- Leave kitchen consumables, existing personal-care items, and unknown names alone.
CREATE TEMP TABLE split_item_targets ON COMMIT DROP AS
SELECT mapping.name, category.id AS category_id
FROM (VALUES
  ('dishwasher salt', 'cleaning-supplies'),
  ('toothpaste', 'personal-care-and-health')
) AS mapping(name, slug)
JOIN ingredient_categories AS category ON category.slug = mapping.slug;

CREATE TEMP TABLE split_item_moves ON COMMIT DROP AS
SELECT item.id, target.category_id
FROM shopping_items AS item
JOIN ingredient_categories AS old ON old.id = item.category_id
JOIN split_item_targets AS target ON target.name = lower(btrim(item.name))
WHERE old.slug IN ('kitchen-and-cleaning', 'personal-care-and-health')
  AND item.category_id <> target.category_id;

CREATE TEMP TABLE split_grocery_moves ON COMMIT DROP AS
SELECT row.id, row.shopping_list_id, row.ingredient_category_id AS old_category_id,
  COALESCE(moved.category_id, target.category_id) AS category_id
FROM shopping_list_items AS row
LEFT JOIN split_item_moves AS moved ON moved.id = row.shopping_item_id
LEFT JOIN ingredient_categories AS old ON old.id = row.ingredient_category_id
LEFT JOIN split_item_targets AS target
  ON row.shopping_item_id IS NULL AND row.grocery_ingredient_id IS NULL
  AND old.slug IN ('kitchen-and-cleaning', 'personal-care-and-health')
  AND target.name = lower(btrim(row.display_label))
WHERE COALESCE(moved.category_id, target.category_id) IS NOT NULL
  AND row.ingredient_category_id <> COALESCE(moved.category_id, target.category_id);

-- Keep destination rows first; append incoming rows in original category/item order.
-- Normalize only source/destination groups whose membership actually changes.
CREATE TEMP TABLE split_grocery_positions ON COMMIT DROP AS
WITH affected AS (
  SELECT shopping_list_id, old_category_id AS category_id FROM split_grocery_moves
  UNION
  SELECT shopping_list_id, category_id FROM split_grocery_moves
), ordered AS (
  SELECT row.id, row.shopping_list_id,
    COALESCE(moved.category_id, row.ingredient_category_id) AS category_id,
    CASE WHEN moved.id IS NULL THEN 0 ELSE 1 END AS incoming,
    category.sort_order AS old_category_order, row.position
  FROM shopping_list_items AS row
  LEFT JOIN split_grocery_moves AS moved ON moved.id = row.id
  JOIN ingredient_categories AS category ON category.id = row.ingredient_category_id
  JOIN affected
    ON affected.shopping_list_id = row.shopping_list_id
    AND affected.category_id = COALESCE(moved.category_id, row.ingredient_category_id)
)
SELECT id, category_id,
  row_number() OVER (
    PARTITION BY shopping_list_id, category_id
    ORDER BY incoming, old_category_order, position, id
  ) - 1 AS position
FROM ordered;

UPDATE shopping_items AS item
SET category_id = moved.category_id
FROM split_item_moves AS moved
WHERE item.id = moved.id;

UPDATE shopping_list_items AS row
SET ingredient_category_id = ranked.category_id, position = ranked.position
FROM split_grocery_positions AS ranked
WHERE row.id = ranked.id
  AND (row.ingredient_category_id IS DISTINCT FROM ranked.category_id
    OR row.position IS DISTINCT FROM ranked.position);

COMMIT;
