-- Add the approved public catalog without changing existing records or aisle order.
BEGIN;

DO $$
BEGIN
  IF (
    SELECT count(*) FROM ingredient_categories
    WHERE slug IN ('kitchen-and-cleaning', 'cleaning-supplies', 'personal-care-and-health')
      AND 'SHOPPING_ITEM' = ANY(applicability)
  ) <> 3 THEN
    RAISE EXCEPTION 'Required shopping-item categories are missing';
  END IF;
END $$;

INSERT INTO shopping_items (id, user_id, name, category_id, icon, updated_at)
SELECT 'public-shopping-item-' || md5(seed.name), NULL, seed.name, category.id, NULL, CURRENT_TIMESTAMP
FROM (VALUES
  ('Toothpaste', 'personal-care-and-health'),
  ('Baking paper', 'kitchen-and-cleaning'),
  ('Dishwasher salt', 'cleaning-supplies'),
  ('Kitchen paper', 'kitchen-and-cleaning'),
  ('Toilet paper', 'personal-care-and-health'),
  ('Mouth wash', 'personal-care-and-health'),
  ('Hand soap', 'personal-care-and-health'),
  ('Flossing sticks', 'personal-care-and-health'),
  ('Shower gel', 'personal-care-and-health'),
  ('Deodorant', 'personal-care-and-health')
) AS seed(name, category_slug)
JOIN ingredient_categories AS category ON category.slug = seed.category_slug
WHERE NOT EXISTS (
  SELECT 1 FROM shopping_items AS existing
  WHERE existing.user_id IS NULL
    AND lower(btrim(existing.name)) = lower(seed.name)
    AND existing.category_id = category.id
)
ON CONFLICT (id) DO NOTHING;

UPDATE shopping_items AS item
SET icon = icons.filename, updated_at = CURRENT_TIMESTAMP
FROM (VALUES
  ('Toothpaste', 'toothpaste.svg'),
  ('Baking paper', 'baking-paper.svg'),
  ('Dishwasher salt', 'dishwasher-salt.svg'),
  ('Kitchen paper', 'kitchen-paper.svg'),
  ('Toilet paper', 'toilet-paper.svg'),
  ('Mouth wash', 'mouthwash.svg'),
  ('Hand soap', 'hand-soap.svg'),
  ('Flossing sticks', 'flossing-sticks.svg'),
  ('Shower gel', 'shower-gel-shampoo.svg'),
  ('Deodorant', 'deodorant.svg')
) AS icons(name, filename)
WHERE item.id = 'public-shopping-item-' || md5(icons.name)
  AND item.user_id IS NULL;

COMMIT;
