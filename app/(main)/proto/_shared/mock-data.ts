// PROTOTYPE — worst-case mock content for /proto/groceries-nav and /proto/saved-lists-nav. Delete with /proto.

export type MockCategory = { id: string; name: string };

export const CATEGORIES: MockCategory[] = [
  { id: "veg", name: "Fruit & vegetables" },
  { id: "bakery", name: "Bakery" },
  { id: "dairy", name: "Dairy, eggs & chilled plant-based alternatives" },
  { id: "meat", name: "Meat & fish" },
  { id: "pantry", name: "Pantry" },
  { id: "spices", name: "Spices & herbs" },
  { id: "frozen", name: "Frozen" },
  { id: "household", name: "Household" },
];

export type MockLayout = { id: string; name: string; isBuiltIn: boolean; order: string[] };

export const LAYOUTS: MockLayout[] = [
  { id: "default", name: "Default", isBuiltIn: true, order: CATEGORIES.map((c) => c.id) },
  {
    id: "continente",
    name: "Continente Colombo",
    isBuiltIn: false,
    order: ["household", "pantry", "spices", "bakery", "meat", "dairy", "frozen", "veg"],
  },
  {
    id: "lidl",
    name: "Lidl Benfica — weekday quick run before work",
    isBuiltIn: false,
    order: ["veg", "bakery", "frozen", "dairy", "meat", "pantry", "spices", "household"],
  },
];

export type MockItem = {
  id: string;
  name: string;
  categoryId: string;
  amount: string | null;
  icon: string | null;
  recipes: string[];
  purchased: boolean;
  supermarketUrl?: string;
};

let n = 0;
const item = (
  categoryId: string,
  name: string,
  amount: string | null,
  icon: string | null,
  recipes: string[] = [],
  purchased = false,
): MockItem => ({ id: `i${++n}`, name, categoryId, amount, icon, recipes, purchased });

const CURRY = "Slow-cooked chickpea & spinach curry with coconut";
const SALMON = "Salmon traybake";
const SHAKSHUKA = "Shakshuka";

export const ITEMS: MockItem[] = [
  item("veg", "Onion", "4", "onion.svg", [CURRY, SHAKSHUKA]),
  item("veg", "Garlic", "1 head", "garlic.svg", [CURRY, SALMON, SHAKSHUKA], true),
  item("veg", "Baby spinach, washed and ready to eat (large family bag)", "400 g", "spinach.svg", [CURRY]),
  item("veg", "Tomato", "6", "tomato.svg", [SHAKSHUKA]),
  item("veg", "Sweet potato", "800 g", "sweet-potato.svg", [SALMON], true),
  item("veg", "Lemon", "2", "lemon.svg", [SALMON]),
  item("veg", "Cucumber", "1", "cucumber.svg"),
  item("veg", "Zucchini", "3", "zucchini.svg", [SALMON]),
  item("veg", "Fresh ginger", "1 thumb", "ginger.svg", [CURRY]),
  item("bakery", "Sourdough loaf", "1", "bread-loaf.svg", [], true),
  item("bakery", "Brioche buns", "6", "brioche-bun.svg"),
  item("dairy", "Eggs", "12", "eggs.svg", [SHAKSHUKA]),
  item("dairy", "Greek yogurt 0% (Continente Seleção)", "500 g", "yogurt.svg"),
  item("dairy", "Feta", "200 g", "feta.svg", [SHAKSHUKA], true),
  item("dairy", "Butter", "250 g", "butter.svg"),
  item("dairy", "Firm tofu", "2 × 400 g", "tofu.svg"),
  item("dairy", "Semi-skimmed milk", "2 L", "milk.svg"),
  item("meat", "Salmon fillets, skin on", "4", "salmon.svg", [SALMON]),
  item("meat", "Chicken breast", "600 g", "chicken-breast.svg"),
  item("meat", "Bacon", "200 g", "bacon.svg"),
  item("pantry", "Chickpeas", "2 cans", "chickpeas.svg", [CURRY]),
  item("pantry", "Basmati rice", "1 kg", "rice.svg", [CURRY]),
  item("pantry", "Spaghetti", "500 g", "spaghetti.svg"),
  item("pantry", "Coconut milk", "400 ml", "canned.svg", [CURRY]),
  item("pantry", "Capers", "1 jar", "capers.svg", [], true),
  item("pantry", "Black olives", "1 jar", "black-olives.svg"),
  item("spices", "Smoked paprika", null, "paprika.svg", [SHAKSHUKA]),
  item("spices", "Cardamom", null, "cardamom.svg", [CURRY]),
  item("spices", "Bay leaves", null, "bay-leaves.svg"),
  item("frozen", "Peas", "1 bag", "peas.svg"),
  item("household", "Toilet paper", "1 pack", "toilet-paper.svg", [], true),
  item("household", "Dish soap", "1", "dish-soap.svg"),
  item("household", "Baking paper", "1 roll", "baking-paper.svg"),
];

export type MockSavedList = { id: string; name: string; itemIds: string[]; updated: string };

export const SAVED_LISTS: MockSavedList[] = [
  { id: "basics", name: "Weekly basics", itemIds: ["i1", "i2", "i12", "i17", "i10", "i31", "i32"], updated: "Edited 2 days ago" },
  { id: "breakfast", name: "Breakfast", itemIds: ["i12", "i13", "i15", "i11"], updated: "Edited last week" },
  {
    id: "party",
    name: "Nelson's birthday barbecue — 14 people, vegetarian options",
    itemIds: ["i11", "i19", "i20", "i7", "i4", "i16", "i26", "i33"],
    updated: "Edited in November",
  },
  { id: "cleaning", name: "Cleaning", itemIds: ["i31", "i32", "i33"], updated: "Edited in October" },
  { id: "empty", name: "Christmas baking", itemIds: [], updated: "Created yesterday" },
];

export const PLAN_LABEL = "Dec 29 – Jan 4";

// ---------------------------------------------------------------------------
// Worst-case fixtures (emil-break-ui). Same shapes as the demo data above.
// Limits: rename caps layout names at 60 chars (lib/validations/shopping-list.ts:68);
// create has no limit (actions/shopping-list-actions.ts:183, lib/db/shopping-list.ts:793).
// Presets are global, not per user (prisma/schema.prisma:156), so the list grows with every account.

export type GroceriesFixture = { items: MockItem[]; layouts: MockLayout[]; activeLayoutId: string };

const ALL = CATEGORIES.map((c) => c.id);
const shuffled = (seed: number) => [...ALL].sort((a, b) => ((a.charCodeAt(0) * seed) % 7) - ((b.charCodeAt(0) * seed) % 7));

export const FIXTURES: Record<string, GroceriesFixture> = {
  demo: { items: ITEMS, layouts: LAYOUTS, activeLayoutId: "continente" },
  worst: {
    // Most rows bought (the shop is nearly done) so the hidden count is large and the visible list short.
    items: ITEMS.map((i, idx) => ({ ...i, purchased: idx % 5 !== 0 })),
    layouts: [
      LAYOUTS[0],
      // No limit on create: a note-to-self name, 86 chars.
      { id: "w1", name: "Pingo Doce Amoreiras (Sunday, after swimming with the kids — park on level -2)", isBuiltIn: false, order: shuffled(3) },
      // Exactly 60 chars, the rename limit.
      { id: "w2", name: "Continente Colombo — piso 0, entrada pelo estacionamento P2", isBuiltIn: false, order: shuffled(5) },
      // Two names that differ only at the end: end-truncation makes them identical.
      { id: "w3", name: "Continente Colombo — weekday run before work", isBuiltIn: false, order: shuffled(2) },
      { id: "w4", name: "Continente Colombo — weekend big shop", isBuiltIn: false, order: shuffled(4) },
      // Unbreakable German compound and a two-letter name.
      { id: "w5", name: "Wochenendeinkaufsreihenfolge", isBuiltIn: false, order: shuffled(6) },
      { id: "w6", name: "BP", isBuiltIn: false, order: ALL },
      // Escaping.
      { id: "w7", name: "Lidl <Benfica> & \"Saldanha\"", isBuiltIn: false, order: shuffled(1) },
    ],
    activeLayoutId: "w1",
  },
  "no-layouts": { items: ITEMS.map((i) => ({ ...i, purchased: false })), layouts: [LAYOUTS[0]], activeLayoutId: "default" },
  one: {
    items: [{ ...ITEMS[2], purchased: true }],
    layouts: [LAYOUTS[0], { ...LAYOUTS[1] }],
    activeLayoutId: "continente",
  },
  many: {
    // 120 items (a big monthly shop) and 40 layouts (global presets across accounts).
    items: Array.from({ length: 120 }, (_, k) => {
      const base = ITEMS[k % ITEMS.length];
      return { ...base, id: `m${k}`, name: k < ITEMS.length ? base.name : `${base.name} (${Math.floor(k / ITEMS.length) + 1})`, purchased: k % 3 === 0 };
    }),
    layouts: [
      LAYOUTS[0],
      ...Array.from({ length: 39 }, (_, k) => ({
        id: `l${k}`,
        name: ["Lidl", "Continente", "Pingo Doce", "Aldi", "Mercadona", "Auchan", "Minipreço"][k % 7] + ` ${["Benfica", "Colombo", "Saldanha", "Alvalade", "Oeiras", "Almada"][k % 6]}${k > 12 ? " — weekend" : ""}`,
        isBuiltIn: false,
        order: shuffled(k + 1),
      })),
    ],
    activeLayoutId: "l20",
  },
};

// Saved lists worst cases. Name limit 60 (lib/validations/ingredient-list.ts:3); names are not unique.
// `i999` is an orphan: its ingredient was deleted (onDelete: SetNull, prisma/schema.prisma:1016), so the
// row still counts in `items.length` but resolves to nothing.
export const SAVED_LIST_FIXTURES: Record<string, MockSavedList[]> = {
  demo: SAVED_LISTS,
  worst: [
    { id: "w1", name: "Mercado de Campo de Ourique — fruta, legumes e peixe fresco!", itemIds: ["i1", "i4", "i6", "i7", "i8", "i18"], updated: "Edited 3 days ago" },
    { id: "w2", name: "Weekly basics", itemIds: ["i1", "i2", "i12", "i17", "i999"], updated: "Edited 2 days ago" },
    { id: "w3", name: "Weekly basics", itemIds: ["i12", "i17"], updated: "Edited in March" },
    { id: "w4", name: "Continente weekly basics — 2 people", itemIds: ["i1", "i12"], updated: "Edited last week" },
    { id: "w5", name: "Continente weekly basics — 4 people", itemIds: ["i1", "i12", "i17"], updated: "Edited last week" },
    { id: "w6", name: "Lidl <Benfica> & co", itemIds: ["i31"], updated: "Edited yesterday" },
    { id: "w7", name: "Jo", itemIds: ["i999"], updated: "Edited in 2025" },
    { id: "w8", name: "Christmas baking", itemIds: [], updated: "Created just now" },
  ],
  empty: [],
  one: [{ id: "o1", name: "Weekly basics", itemIds: ["i12"], updated: "Edited today" }],
  many: Array.from({ length: 25 }, (_, k) => ({
    id: `m${k}`,
    name: ["Weekly basics", "Breakfast", "Cleaning", "Baby", "Pets", "BBQ", "Lunchboxes", "Pharmacy"][k % 8] + (k >= 8 ? ` ${Math.floor(k / 8) + 1}` : ""),
    itemIds: ITEMS.slice(0, (k * 7) % ITEMS.length).map((i) => i.id),
    updated: "Edited this month",
  })),
};

// Catalog ingredients for /proto/list-filters: same items plus nutrition per 100 g, descriptors and brands.
export type MockCatalogItem = MockItem & {
  descriptor: string | null;
  brand: string | null;
  calories: number;
  fats: number;
  carbs: number;
  proteins: number;
};

const DESCRIPTORS: Record<string, [string | null, string | null]> = {
  i3: ["washed", "Continente"],
  i13: ["0% fat", "Continente Seleção"],
  i16: ["firm", null],
  i18: ["skin on", null],
  i22: ["basmati", "Cigala"],
  i24: ["light", "Ayam"],
};

export const CATALOG_ITEMS: MockCatalogItem[] = [
  ...ITEMS,
  item("veg", "Avocado", null, "avocado.svg"),
  item("veg", "Broccoli", null, "broccoli.svg"),
  item("veg", "Carrot", null, "carrot.svg"),
  item("veg", "Cauliflower", null, "cauliflower.svg"),
  item("veg", "Brussels sprouts", null, "brussels-sprouts.svg"),
  item("dairy", "Brie", null, "brie-cheese.svg"),
  item("dairy", "Cheddar, extra mature", null, "cheddar.svg"),
  item("meat", "Bacalhau (dried salted cod)", null, "bacalhau.svg"),
  item("pantry", "Black beans", null, "black-beans.svg"),
  item("pantry", "Bulgur", null, "bulgur.svg"),
  item("spices", "Basil", null, "basil.svg"),
  item("spices", "Caraway", null, "caraway.svg"),
].map((i, k) => {
  const [descriptor, brand] = DESCRIPTORS[i.id] ?? [null, null];
  return {
    ...i,
    descriptor,
    brand,
    calories: 20 + ((k * 37) % 880),
    fats: Math.round(((k * 13) % 900) / 10) / 1,
    carbs: (k * 7) % 80,
    proteins: (k * 3) % 30,
  };
});
