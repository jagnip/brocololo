import { getPlanForGroceries } from "@/lib/db/planner";
import { Prisma } from "@/src/generated/client";
import type { GroceryGenerationExclusions } from "@/lib/groceries/generation-options";
import { buildGroceryMealOptionsFromSlots } from "@/lib/groceries/generation-options";
import type { GroceryMealOption } from "@/lib/groceries/generation-options";
import { transformPlanToShoppingListRows } from "@/lib/groceries/helpers";
import { deriveSubstitutionsAllowed } from "@/lib/groceries/substitutions";
import { applyUserGroceryOverridesToListItems } from "@/lib/groceries/apply-user-grocery-overrides-to-list";
import { resolveShoppingItemCustomizations } from "@/lib/db/shopping-items";
import type { PlanSlotData } from "@/lib/groceries/helpers";
import { prisma } from "@/lib/db/index";
import { getIngredientCustomizationMap } from "@/lib/db/ingredients";

async function assertPlanOwned(userId: string, planId: string) {
  const plan = await prisma.plan.findFirst({
    where: { id: planId, userId },
    select: { id: true },
  });
  if (!plan) {
    throw new Error("PLAN_NOT_FOUND");
  }
}

let cachedGramUnitId: string | null | undefined;
const TRANSIENT_DB_MAX_ATTEMPTS = 3;
const TRANSIENT_DB_RETRY_DELAYS_MS = [150, 400];
const TRANSIENT_COMPUTE_NODE_PATTERNS = [
  "couldn't connect to compute node",
  "could not connect to compute node",
  "connection reset",
  "timeout",
];

function isTransientComputeNodeError(error: unknown) {
  if (!(error instanceof Error)) return false;
  const message = error.message.toLowerCase();
  return TRANSIENT_COMPUTE_NODE_PATTERNS.some((pattern) =>
    message.includes(pattern),
  );
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withTransientDbRetry<T>(
  run: () => Promise<T>,
  context: string,
): Promise<T> {
  for (let attempt = 1; attempt <= TRANSIENT_DB_MAX_ATTEMPTS; attempt += 1) {
    try {
      return await run();
    } catch (error) {
      const canRetry =
        isTransientComputeNodeError(error) &&
        attempt < TRANSIENT_DB_MAX_ATTEMPTS;
      if (!canRetry) throw error;
      // Compute nodes can be cold briefly; small backoff avoids surfacing a
      // user-facing crash for transient wake-up/connect failures.
      await delay(TRANSIENT_DB_RETRY_DELAYS_MS[attempt - 1] ?? 500);
      console.warn(
        `[db retry] ${context}: transient error on attempt ${attempt}, retrying.`,
      );
    }
  }
  throw new Error("UNREACHABLE_RETRY_EXIT");
}

type CategoryOrderSource = {
  ingredientCategoryId: string;
  position: number;
};

function buildCategoryOrderIds(input: {
  categoryIdsByDefaultOrder: string[];
  categoryOrders: CategoryOrderSource[];
}) {
  const knownCategoryIds = new Set(input.categoryIdsByDefaultOrder);
  const orderedFromPreset = [...input.categoryOrders]
    .sort((a, b) => a.position - b.position)
    .map((row) => row.ingredientCategoryId)
    .filter((categoryId, index, all) => all.indexOf(categoryId) === index)
    .filter((categoryId) => knownCategoryIds.has(categoryId));
  const missingByDefaultOrder = input.categoryIdsByDefaultOrder.filter(
    (categoryId) => !orderedFromPreset.includes(categoryId),
  );
  return [...orderedFromPreset, ...missingByDefaultOrder];
}

/** Built-in "Default" always follows IngredientCategory.sortOrder — never stale DB rows. */
export function resolvePresetCategoryOrderIds(
  preset:
    | { isBuiltIn: boolean; categoryOrders: CategoryOrderSource[] }
    | null
    | undefined,
  categoryIdsByDefaultOrder: string[],
) {
  if (preset?.isBuiltIn) return categoryIdsByDefaultOrder;
  return buildCategoryOrderIds({
    categoryIdsByDefaultOrder,
    categoryOrders: preset?.categoryOrders ?? [],
  });
}

/** Resolves the canonical gram unit id for aggregated grocery rows (unitName "g", unitId null). */
export async function getGramUnitId(): Promise<string | null> {
  if (cachedGramUnitId !== undefined) return cachedGramUnitId;
  const row = await prisma.unit.findUnique({
    where: { name: "g" },
    select: { id: true },
  });
  cachedGramUnitId = row?.id ?? null;
  return cachedGramUnitId;
}

/**
 * Ensures built-in "Default" layout preset exists and its category order matches all IngredientCategory rows.
 */
export async function ensureDefaultShoppingLayoutPreset(
  tx: Prisma.TransactionClient,
): Promise<string> {
  let preset = await tx.shoppingLayoutPreset.findFirst({
    where: { name: "Default", isBuiltIn: true },
  });
  if (!preset) {
    preset = await tx.shoppingLayoutPreset.create({
      data: { name: "Default", isBuiltIn: true },
    });
  }

  const categories = await tx.ingredientCategory.findMany({
    orderBy: { sortOrder: "asc" },
    select: { id: true },
  });

  // Fully replace built-in aisle order so DB stays aligned with sortOrder.
  await tx.shoppingLayoutPresetCategory.deleteMany({
    where: { presetId: preset.id },
  });
  if (categories.length > 0) {
    await tx.shoppingLayoutPresetCategory.createMany({
      data: categories.map((category, position) => ({
        presetId: preset.id,
        ingredientCategoryId: category.id,
        position,
      })),
    });
  }

  return preset.id;
}

/**
 * Rebuilds every shopping layout preset’s aisle list so it includes all current
 * `IngredientCategory` rows (default `sortOrder`, preserving prior order where
 * categories still exist). Run after bulk category changes in production.
 */
export async function rebuildAllShoppingLayoutPresetCategoryOrders(
  tx: Prisma.TransactionClient,
) {
  const categories = await tx.ingredientCategory.findMany({
    orderBy: { sortOrder: "asc" },
    select: { id: true },
  });
  if (categories.length === 0) return;

  const presets = await tx.shoppingLayoutPreset.findMany({
    include: {
      categoryOrders: {
        select: { ingredientCategoryId: true, position: true },
        orderBy: { position: "asc" },
      },
    },
  });

  const categoryIdsByDefaultOrder = categories.map((category) => category.id);

  for (const preset of presets) {
    const mergedCategoryOrder = preset.isBuiltIn
      ? categoryIdsByDefaultOrder
      : buildCategoryOrderIds({
          categoryIdsByDefaultOrder,
          categoryOrders: preset.categoryOrders,
        });
    await tx.shoppingLayoutPresetCategory.deleteMany({
      where: { presetId: preset.id },
    });
    await tx.shoppingLayoutPresetCategory.createMany({
      data: mergedCategoryOrder.map((ingredientCategoryId, position) => ({
        presetId: preset.id,
        ingredientCategoryId,
        position,
      })),
    });
  }
}

/** Batch-ensures GroceryIngredient rows exist (one round-trip per phase; avoids N sequential queries in a tx). */
async function ensureGroceryIngredientsForIngredientIds(
  tx: Prisma.TransactionClient,
  ingredientIds: string[],
): Promise<
  Array<{
    id: string;
    ingredientId: string;
    additionalInfo: string | null;
    substitutionsAllowed: boolean;
    substitutionNote: string | null;
  }>
> {
  if (ingredientIds.length === 0) return [];

  let rows = await tx.groceryIngredient.findMany({
    where: { ingredientId: { in: ingredientIds } },
  });
  const have = new Set(rows.map((r) => r.ingredientId));
  const missing = ingredientIds.filter((id) => !have.has(id));
  if (missing.length > 0) {
    await tx.groceryIngredient.createMany({
      data: missing.map((ingredientId) => ({
        ingredientId,
        substitutionsAllowed: false,
      })),
      skipDuplicates: true,
    });
    rows = await tx.groceryIngredient.findMany({
      where: { ingredientId: { in: ingredientIds } },
    });
  }
  return rows;
}

export function slotsToPlanSlotData(
  plan: NonNullable<Awaited<ReturnType<typeof getPlanForGroceries>>>,
): PlanSlotData[] {
  const scheduled = plan.slots.map((s) => ({
    recipeId: s.recipeId,
    extraPortions: s.extraPortions,
    isRolledOver: s.isRolledOver,
    alreadyCooked: s.alreadyCooked,
    batchGroupId: s.batchGroupId,
    cookingFamilyMemberIds: s.cookingFamilyMemberIds,
    familyMembers: plan.familyMembers,
    recipe: s.recipe as PlanSlotData["recipe"],
    customName: s.customName,
    customIngredients: s.customIngredients,
  }));
  const stored: PlanSlotData[] = [];
  for (const batch of plan.batches) {
    const source = scheduled.find((slot) => slot.batchGroupId === batch.id && slot.recipeId === batch.recipeId);
    if (!source?.recipe || source.alreadyCooked) continue;
    for (const row of batch.storageRows) {
      for (let index = 0; index < row.count; index += 1) {
        stored.push({ ...source, extraPortions: 0, isStorage: true, cookingFamilyMemberIds: row.cookingFamilyMemberIds });
      }
    }
  }
  return [...scheduled, ...stored];
}

export async function getGroceryGenerationMealOptionsForPlan(
  userId: string,
  planId: string,
): Promise<GroceryMealOption[] | null> {
  const plan = await getPlanForGroceries(userId, planId);
  if (!plan) return null;
  return buildGroceryMealOptionsFromSlots(slotsToPlanSlotData(plan).map((slot) => ({
    ...slot,
    recipeId: slot.recipeId ?? null,
    customName: slot.customName ?? null,
    customIngredients: slot.customIngredients,
    recipe: slot.recipe ?? null,
  })));
}

/**
 * Replaces shopping list items for the plan from current planner slots (full plan date range).
 */
export async function generateShoppingListForPlan(
  userId: string,
  planId: string,
  exclusions: GroceryGenerationExclusions = {
    excludedRecipeIds: [],
    excludedCustomMealKeys: [],
  },
): Promise<
  | { ok: true; shoppingListId: string }
  | { ok: false; error: "plan_not_found" | "no_gram_unit" }
> {
  const plan = await getPlanForGroceries(userId, planId);
  if (!plan) return { ok: false, error: "plan_not_found" };

  const rows = transformPlanToShoppingListRows(
    slotsToPlanSlotData(plan),
    exclusions,
  );
  if (rows.length === 0) {
    const emptyListId = await prisma.$transaction(
      async (tx) => {
        const defaultPresetId = await ensureDefaultShoppingLayoutPreset(tx);
        const user = await tx.user.findUnique({ where: { id: userId }, select: { activeShoppingLayoutPreset: { select: { id: true, ownerId: true } } } });
        const presetId = user?.activeShoppingLayoutPreset?.ownerId === userId ? user.activeShoppingLayoutPreset.id : defaultPresetId;
        const list = await tx.shoppingList.upsert({
          where: { planId },
          create: { planId, activeLayoutPresetId: presetId },
          // Preserve the user's chosen active preset for this list.
          update: {},
        });
        await tx.shoppingListItem.deleteMany({ where: { shoppingListId: list.id } });
        return list.id;
      },
      { timeout: 15_000 },
    );
    return { ok: true, shoppingListId: emptyListId };
  }

  const gramUnitId = await getGramUnitId();
  if (!gramUnitId) return { ok: false, error: "no_gram_unit" };

  const distinctIngredientIds = [...new Set(rows.map((r) => r.ingredientId))];

  const [ingredientOwners, customizationMap] = await Promise.all([
    prisma.ingredient.findMany({
      where: { id: { in: distinctIngredientIds } },
      select: { id: true, userId: true },
    }),
    getIngredientCustomizationMap(userId, distinctIngredientIds),
  ]);
  const ingredientOwnerById = new Map(
    ingredientOwners.map((row) => [row.id, row.userId] as const),
  );

  const shoppingListId = await prisma.$transaction(
    async (tx) => {
      const defaultPresetId = await ensureDefaultShoppingLayoutPreset(tx);
      const user = await tx.user.findUnique({ where: { id: userId }, select: { activeShoppingLayoutPreset: { select: { id: true, ownerId: true } } } });
      const presetId = user?.activeShoppingLayoutPreset?.ownerId === userId ? user.activeShoppingLayoutPreset.id : defaultPresetId;
      const profiles = await ensureGroceryIngredientsForIngredientIds(
        tx,
        distinctIngredientIds,
      );
      const groceryByIngredient = new Map(
        profiles.map((p) => [p.ingredientId, p.id] as const),
      );
      const profileByIngredientId = new Map(
        profiles.map((p) => [p.ingredientId, p] as const),
      );

      const list = await tx.shoppingList.upsert({
        where: { planId },
        create: { planId, activeLayoutPresetId: presetId },
        // Preserve previously selected layout on regeneration.
        update: {},
      });

      await tx.shoppingListItem.deleteMany({ where: { shoppingListId: list.id } });

      const categoryIds = [...new Set(rows.map((r) => r.ingredientCategoryId))];
      const categorySort = new Map(
        rows.map((r) => [r.ingredientCategoryId, r.categorySortOrder] as const),
      );
      categoryIds.sort(
        (a, b) => (categorySort.get(a) ?? 0) - (categorySort.get(b) ?? 0),
      );

      const createPayload: Prisma.ShoppingListItemCreateManyInput[] = [];

      for (const categoryId of categoryIds) {
        const inCat = rows
          .filter((r) => r.ingredientCategoryId === categoryId)
          .sort((a, b) => a.ingredientName.localeCompare(b.ingredientName));

        inCat.forEach((line, position) => {
          const groceryIngredientId = groceryByIngredient.get(line.ingredientId)!;
          const resolvedUnitId =
            line.unitId ??
            (line.unitName === "g" && line.amount !== null ? gramUnitId : null);
          const profile = profileByIngredientId.get(line.ingredientId);
          const isGlobalIngredient = ingredientOwnerById.get(line.ingredientId) === null;
          const overlay = customizationMap.get(line.ingredientId);
          const additionalInfo = isGlobalIngredient
            ? overlay?.additionalInfo ?? null
            : profile?.additionalInfo ?? null;
          const substitutionNote = isGlobalIngredient
            ? overlay?.substitutionNote ?? null
            : profile?.substitutionNote ?? null;

          createPayload.push({
            shoppingListId: list.id,
            groceryIngredientId,
            ingredientCategoryId: line.ingredientCategoryId,
            displayLabel: line.ingredientName,
            unitId: resolvedUnitId,
            amount: line.amount,
            additionalInfo,
            substitutionsAllowed: deriveSubstitutionsAllowed(substitutionNote),
            substitutionNote,
            purchased: false,
            recipeAttribution:
              line.recipeNames.length > 0 ? line.recipeNames.join(", ") : null,
            position,
          });
        });
      }

      await tx.shoppingListItem.createMany({ data: createPayload });

      return list.id;
    },
    { timeout: 15_000 },
  );

  return { ok: true, shoppingListId: shoppingListId };
}

/** Shopping list with items for groceries UI (sorted by category then position). */
export async function getShoppingListById(shoppingListId: string) {
  const allCategories = await withTransientDbRetry(
    () =>
      prisma.ingredientCategory.findMany({
        orderBy: { sortOrder: "asc" },
        select: { id: true, sortOrder: true },
      }),
    "getShoppingListById:ingredientCategory.findMany",
  );
  const list = await withTransientDbRetry(
    () =>
      prisma.shoppingList.findUnique({
        where: { id: shoppingListId },
        include: {
          plan: { select: { id: true, userId: true, startDate: true, endDate: true } },
          activeLayoutPreset: {
            include: {
              categoryOrders: {
                select: { ingredientCategoryId: true, position: true },
                orderBy: { position: "asc" },
              },
            },
          },
          items: {
            include: {
              category: true,
              unit: true,
              groceryIngredient: {
                include: {
                  ingredient: {
                    select: {
                      id: true,
                      userId: true,
                      name: true,
                      descriptor: true,
                      brand: true,
                      icon: true,
                      supermarketUrl: true,
                    },
                  },
                },
              },
              shoppingItem: true,
            },
          },
        },
      }),
    "getShoppingListById:shoppingList.findUnique",
  );

  if (!list) return null;

  const layoutPresets = await withTransientDbRetry(
    () =>
      prisma.shoppingLayoutPreset.findMany({
        where: { OR: [{ ownerId: list.plan.userId }, { isBuiltIn: true }] },
        orderBy: [{ isBuiltIn: "desc" }, { name: "asc" }],
        include: {
          categoryOrders: {
            select: { ingredientCategoryId: true, position: true },
            orderBy: { position: "asc" },
          },
        },
      }),
    "getShoppingListById:shoppingLayoutPreset.findMany",
  );
  const categoryIdsByDefaultOrder = allCategories.map((category) => category.id);
  const effectiveCategoryOrderIds = resolvePresetCategoryOrderIds(
    list.activeLayoutPreset,
    categoryIdsByDefaultOrder,
  );
  const categoryOrderRank = new Map(
    effectiveCategoryOrderIds.map((categoryId, index) => [categoryId, index] as const),
  );

  list.items.sort((a, b) => {
    const leftOrder = categoryOrderRank.get(a.ingredientCategoryId) ?? Number.MAX_SAFE_INTEGER;
    const rightOrder = categoryOrderRank.get(b.ingredientCategoryId) ?? Number.MAX_SAFE_INTEGER;
    if (leftOrder !== rightOrder) {
      return leftOrder - rightOrder;
    }
    if (a.position !== b.position) return a.position - b.position;
    return a.displayLabel.localeCompare(b.displayLabel);
  });

  return {
    ...list,
    items: list.items.map((item) => ({
      ...item,
      shoppingItem: item.shoppingItem?.userId === null
        ? { ...item.shoppingItem, supermarketUrl: null, additionalInfo: null, substitutionNote: null }
        : item.shoppingItem,
    })),
    effectiveCategoryOrderIds,
    layoutPresets: layoutPresets.map((preset) => ({
      id: preset.id,
      name: preset.name,
      isBuiltIn: preset.isBuiltIn,
      categoryOrderIds: resolvePresetCategoryOrderIds(
        preset,
        categoryIdsByDefaultOrder,
      ),
    })),
  };
}

/** Apply per-user grocery overlays on global catalog ingredients when reading lists. */
async function applyUserGroceryOverrides<
  T extends {
    items: Array<{
      additionalInfo: string | null;
      substitutionsAllowed: boolean;
      substitutionNote: string | null;
      groceryIngredient: {
        ingredient: {
          id: string;
          userId: string | null;
          supermarketUrl: string | null;
        };
      } | null;
    }>;
  },
>(userId: string, list: T): Promise<T> {
  const globalIngredientIds = list.items
    .map((item) => item.groceryIngredient?.ingredient)
    .filter(
      (ingredient): ingredient is NonNullable<typeof ingredient> =>
        Boolean(ingredient && ingredient.userId === null),
    )
    .map((ingredient) => ingredient.id);

  if (globalIngredientIds.length === 0) {
    return list;
  }

  const customizationMap = await getIngredientCustomizationMap(
    userId,
    globalIngredientIds,
  );

  return {
    ...list,
    items: applyUserGroceryOverridesToListItems(list.items, customizationMap),
  };
}

/** Shopping list for an owned plan (auth via userId). */
export async function getShoppingListByPlanId(userId: string, planId: string) {
  await assertPlanOwned(userId, planId);
  const row = await prisma.shoppingList.findUnique({
    where: { planId },
    select: { id: true },
  });
  if (!row) return null;
  const list = await getShoppingListById(row.id);
  if (!list) return null;
  const shoppingItems = list.items.flatMap((item) => item.shoppingItem ? [item.shoppingItem] : []);
  const resolved = await resolveShoppingItemCustomizations(userId, shoppingItems);
  const byId = new Map(resolved.map((item) => [item.id, item]));
  return applyUserGroceryOverrides(userId, {
    ...list,
    items: list.items.map((item) => ({ ...item, shoppingItem: item.shoppingItem ? byId.get(item.shoppingItem.id) ?? null : null })),
  });
}

export async function setShoppingListActiveLayoutPresetForList(input: {
  shoppingListId: string;
  presetId: string;
}) {
  return prisma.$transaction(async (tx) => {
    const list = await tx.shoppingList.findUnique({
      where: { id: input.shoppingListId },
      select: { id: true, planId: true, plan: { select: { userId: true } } },
    });
    if (!list) throw new Error("SHOPPING_LIST_NOT_FOUND");

    const preset = await tx.shoppingLayoutPreset.findFirst({
      where: { id: input.presetId, OR: [{ ownerId: list.plan.userId }, { isBuiltIn: true }] },
      select: { id: true },
    });
    if (!preset) throw new Error("SHOPPING_LAYOUT_PRESET_NOT_FOUND");

    await tx.shoppingList.update({
      where: { id: list.id },
      data: { activeLayoutPresetId: preset.id },
    });

    return { planId: list.planId, presetId: preset.id };
  });
}

export async function setShoppingListItemPurchasedForList(input: {
  shoppingListId: string;
  itemId: string;
  purchased: boolean;
}) {
  const item = await prisma.shoppingListItem.findFirst({
    where: {
      id: input.itemId,
      shoppingListId: input.shoppingListId,
    },
    select: { id: true },
  });
  if (!item) {
    throw new Error("SHOPPING_LIST_ITEM_NOT_FOUND");
  }
  return prisma.shoppingListItem.update({
    where: { id: input.itemId },
    data: { purchased: input.purchased },
    select: {
      id: true,
      purchased: true,
      shoppingList: {
        select: {
          planId: true,
        },
      },
    },
  });
}

export async function setShoppingListActiveLayoutPreset(input: {
  userId: string;
  planId: string;
  presetId: string;
}) {
  const list = await prisma.shoppingList.findFirst({
    where: { planId: input.planId, plan: { userId: input.userId } },
    select: { id: true },
  });
  if (!list) throw new Error("SHOPPING_LIST_NOT_FOUND");

  return setShoppingListActiveLayoutPresetForList({
    shoppingListId: list.id,
    presetId: input.presetId,
  });
}

export async function deleteShoppingLayoutPreset(input: {
  userId: string;
  planId: string;
  presetId: string;
}) {
  return prisma.$transaction(async (tx) => {
    const list = await tx.shoppingList.findFirst({
      where: { planId: input.planId, plan: { userId: input.userId } },
      select: { id: true, planId: true, activeLayoutPresetId: true },
    });
    if (!list) throw new Error("SHOPPING_LIST_NOT_FOUND");

    const preset = await tx.shoppingLayoutPreset.findFirst({
      where: { id: input.presetId, OR: [{ ownerId: input.userId }, { isBuiltIn: true }] },
      select: { id: true, isBuiltIn: true, name: true },
    });
    if (!preset) throw new Error("SHOPPING_LAYOUT_PRESET_NOT_FOUND");
    if (preset.isBuiltIn) throw new Error("SHOPPING_LAYOUT_PRESET_BUILT_IN");

    const defaultPresetId = await ensureDefaultShoppingLayoutPreset(tx);
    const wasActive = list.activeLayoutPresetId === preset.id;

    await tx.shoppingList.updateMany({
      where: { activeLayoutPresetId: preset.id },
      data: { activeLayoutPresetId: defaultPresetId },
    });

    await tx.shoppingLayoutPreset.delete({
      where: { id: preset.id },
    });

    return {
      planId: list.planId,
      deletedPresetId: preset.id,
      deletedPresetName: preset.name,
      activePresetId: wasActive ? defaultPresetId : list.activeLayoutPresetId,
      wasActive,
    };
  });
}

/** @deprecated Use deleteShoppingLayoutPreset — kept as an alias for callers. */
export async function deleteActiveShoppingLayoutPreset(input: {
  userId: string;
  planId: string;
  presetId: string;
}) {
  return deleteShoppingLayoutPreset(input);
}

/** Updates category order on an existing custom layout preset (built-in presets cannot be edited). */
export async function updateShoppingLayoutPreset(input: {
  userId: string;
  planId: string;
  presetId: string;
  orderedCategoryIds: string[];
}) {
  return prisma.$transaction(async (tx) => {
    const list = await tx.shoppingList.findFirst({
      where: { planId: input.planId, plan: { userId: input.userId } },
      select: { id: true, planId: true },
    });
    if (!list) throw new Error("SHOPPING_LIST_NOT_FOUND");

    const preset = await tx.shoppingLayoutPreset.findFirst({
      where: { id: input.presetId, OR: [{ ownerId: input.userId }, { isBuiltIn: true }] },
      select: { id: true, isBuiltIn: true },
    });
    if (!preset) throw new Error("SHOPPING_LAYOUT_PRESET_NOT_FOUND");
    if (preset.isBuiltIn) throw new Error("SHOPPING_LAYOUT_PRESET_BUILT_IN");

    const allCategories = await tx.ingredientCategory.findMany({
      orderBy: { sortOrder: "asc" },
      select: { id: true },
    });
    const normalizedCategoryOrder = buildCategoryOrderIds({
      categoryIdsByDefaultOrder: allCategories.map((category) => category.id),
      categoryOrders: input.orderedCategoryIds.map((ingredientCategoryId, position) => ({
        ingredientCategoryId,
        position,
      })),
    });

    await tx.shoppingLayoutPresetCategory.deleteMany({
      where: { presetId: preset.id },
    });
    await tx.shoppingLayoutPresetCategory.createMany({
      data: normalizedCategoryOrder.map((ingredientCategoryId, position) => ({
        presetId: preset.id,
        ingredientCategoryId,
        position,
      })),
    });

    return { planId: list.planId, presetId: preset.id };
  });
}

export async function renameShoppingLayoutPreset(input: {
  userId: string;
  planId: string;
  presetId: string;
  name: string;
}) {
  const trimmedName = input.name.trim();
  if (!trimmedName) throw new Error("SHOPPING_LAYOUT_PRESET_NAME_REQUIRED");
  if (trimmedName.replace(/\s+/g, " ").toLowerCase() === "default") throw new Error("SHOPPING_LAYOUT_PRESET_NAME_TAKEN");

  await assertPlanOwned(input.userId, input.planId);

  const preset = await prisma.shoppingLayoutPreset.findFirst({
    where: { id: input.presetId, OR: [{ ownerId: input.userId }, { isBuiltIn: true }] },
    select: { id: true, isBuiltIn: true, name: true },
  });
  if (!preset) throw new Error("SHOPPING_LAYOUT_PRESET_NOT_FOUND");
  if (preset.isBuiltIn) throw new Error("SHOPPING_LAYOUT_PRESET_BUILT_IN");

  try {
    await prisma.shoppingLayoutPreset.update({
      where: { id: preset.id },
      data: { name: trimmedName },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw new Error("SHOPPING_LAYOUT_PRESET_NAME_TAKEN");
    throw error;
  }

  return { planId: input.planId, presetId: preset.id, name: trimmedName };
}

/** Removes the shopping list for a plan (items and share links cascade). */
export async function deleteShoppingListForPlan(input: {
  userId: string;
  planId: string;
}) {
  await assertPlanOwned(input.userId, input.planId);
  const list = await prisma.shoppingList.findUnique({
    where: { planId: input.planId },
    select: { id: true },
  });
  if (!list) throw new Error("SHOPPING_LIST_NOT_FOUND");

  await prisma.shoppingList.delete({ where: { id: list.id } });
  return { planId: input.planId };
}

export async function saveShoppingLayoutPreset(input: {
  userId: string;
  planId: string;
  presetName: string;
  orderedCategoryIds: string[];
}) {
  const trimmedPresetName = input.presetName.trim();
  if (!trimmedPresetName) throw new Error("SHOPPING_LAYOUT_PRESET_NAME_REQUIRED");
  if (trimmedPresetName.replace(/\s+/g, " ").toLowerCase() === "default") throw new Error("SHOPPING_LAYOUT_PRESET_NAME_TAKEN");

  return prisma.$transaction(async (tx) => {
    const list = await tx.shoppingList.findFirst({
      where: { planId: input.planId, plan: { userId: input.userId } },
      select: { id: true, planId: true },
    });
    if (!list) throw new Error("SHOPPING_LIST_NOT_FOUND");

    const allCategories = await tx.ingredientCategory.findMany({
      orderBy: { sortOrder: "asc" },
      select: { id: true },
    });
    const normalizedCategoryOrder = buildCategoryOrderIds({
      categoryIdsByDefaultOrder: allCategories.map((category) => category.id),
      categoryOrders: input.orderedCategoryIds.map((ingredientCategoryId, position) => ({
        ingredientCategoryId,
        position,
      })),
    });

    const preset = await tx.shoppingLayoutPreset.create({
      data: { name: trimmedPresetName, ownerId: input.userId },
      select: { id: true, isBuiltIn: true },
    });

    await tx.shoppingLayoutPresetCategory.deleteMany({
      where: { presetId: preset.id },
    });
    await tx.shoppingLayoutPresetCategory.createMany({
      data: normalizedCategoryOrder.map((ingredientCategoryId, position) => ({
        presetId: preset.id,
        ingredientCategoryId,
        position,
      })),
    });

    await tx.user.update({
      where: { id: input.userId },
      data: { activeShoppingLayoutPresetId: preset.id },
    });

    await tx.shoppingList.update({
      where: { id: list.id },
      data: { activeLayoutPresetId: preset.id },
    });

    return { planId: list.planId, presetId: preset.id };
  }).catch((error: unknown) => {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw new Error("SHOPPING_LAYOUT_PRESET_NAME_TAKEN");
    throw error;
  });
}

/** True when a persisted shopping list row exists for the plan (regenerating replaces its lines). */
export async function planHasShoppingList(
  userId: string,
  planId: string,
): Promise<boolean> {
  const row = await prisma.shoppingList.findFirst({
    where: { planId, plan: { userId } },
    select: { id: true },
  });
  return row != null;
}

/** Updates one shopping-list item purchased flag and returns parent plan id for revalidation. */
export async function setShoppingListItemPurchased(input: {
  userId: string;
  itemId: string;
  purchased: boolean;
}) {
  const item = await prisma.shoppingListItem.findFirst({
    where: {
      id: input.itemId,
      shoppingList: { plan: { userId: input.userId } },
    },
    select: { id: true, shoppingListId: true },
  });
  if (!item) {
    throw new Error("SHOPPING_LIST_ITEM_NOT_FOUND");
  }
  return setShoppingListItemPurchasedForList({
    shoppingListId: item.shoppingListId,
    itemId: input.itemId,
    purchased: input.purchased,
  });
}

export async function updateShoppingListItems(input: {
  userId: string;
  planId: string;
  // Rows added in the form. They have no DB id yet (the temp client id is not
  // sent through here); the server assigns a real id and a per-category position.
  itemsToCreate: Array<{
    ingredientId: string | null;
    shoppingItemId?: string | null;
    ingredientCategoryId: string;
    displayLabel: string;
    unitId: string | null;
    amount: number | null;
    additionalInfo: string | null;
    substitutionsAllowed: boolean;
    substitutionNote: string | null;
  }>;
  // Existing rows being edited. Each id must already belong to this list.
  itemsToUpdate: Array<{
    id: string;
    ingredientId: string | null;
    shoppingItemId?: string | null;
    ingredientCategoryId: string;
    displayLabel: string;
    unitId: string | null;
    amount: number | null;
    additionalInfo: string | null;
    substitutionsAllowed: boolean;
    substitutionNote: string | null;
  }>;
  // IDs of rows whose name was cleared on the client; these rows are removed
  // from the persisted list as part of this transaction.
  itemIdsToDelete: string[];
}) {
  return prisma.$transaction(
    async (tx) => {
      const list = await tx.shoppingList.findFirst({
        where: { planId: input.planId, plan: { userId: input.userId } },
        select: { id: true, planId: true },
      });
      if (!list) {
        throw new Error("SHOPPING_LIST_NOT_FOUND");
      }

      const updateIds = [...new Set(input.itemsToUpdate.map((row) => row.id))];
      const deleteIds = [...new Set(input.itemIdsToDelete)];
      // Validate update + delete IDs against this list in one round-trip so
      // callers can't sneak rows from another list into either bucket. New
      // rows are not in the guard because they have no DB id yet.
      const allIds = [...new Set([...updateIds, ...deleteIds])];
      const existingRows = await tx.shoppingListItem.findMany({
        where: { shoppingListId: list.id, id: { in: allIds } },
        select: { id: true, ingredientCategoryId: true },
      });
      if (existingRows.length !== allIds.length) {
        // Guard against accidentally updating/deleting rows from another list.
        throw new Error("INVALID_ITEM_SELECTION");
      }

      if (deleteIds.length > 0) {
        await tx.shoppingListItem.deleteMany({
          where: { shoppingListId: list.id, id: { in: deleteIds } },
        });
      }

      // Resolve grocery / category lookups across BOTH buckets in one round-trip
      // so create and update share the same maps.
      const ingredientIds = [
        ...new Set(
          [...input.itemsToCreate, ...input.itemsToUpdate]
            .map((row) => row.ingredientId)
            .filter((id): id is string => Boolean(id)),
        ),
      ];
      const shoppingItemIds = [
        ...new Set(
          [...input.itemsToCreate, ...input.itemsToUpdate]
            .map((row) => row.shoppingItemId)
            .filter((id): id is string => Boolean(id)),
        ),
      ];
      const ingredients = await tx.ingredient.findMany({
        where: { id: { in: ingredientIds }, logOnly: false, OR: [{ userId: null }, { userId: input.userId }] },
        select: { id: true, categoryId: true },
      });
      if (ingredients.length !== ingredientIds.length || ingredients.some((ingredient) => ingredient.categoryId == null)) {
        throw new Error("INGREDIENT_NOT_FOUND");
      }
      const groceryProfiles = await ensureGroceryIngredientsForIngredientIds(tx, ingredientIds);
      const groceryIdByIngredientId = new Map(
        groceryProfiles.map((profile) => [profile.ingredientId, profile.id] as const),
      );
      const categoryIdByIngredientId = new Map(
        ingredients.map((ingredient) => [ingredient.id, ingredient.categoryId] as const),
      );
      const shoppingItems = await tx.shoppingItem.findMany({
        where: {
          id: { in: shoppingItemIds },
          OR: [{ userId: null }, { userId: input.userId }],
        },
        select: { id: true, categoryId: true },
      });
      const categoryIdByShoppingItemId = new Map(
        shoppingItems.map((item) => [item.id, item.categoryId] as const),
      );

      // Resolve final category id for a row: when an ingredient is selected
      // we trust the ingredient's home category over whatever the client sent,
      // matching the existing update path.
      const resolveCategoryId = (row: {
        ingredientId: string | null;
        shoppingItemId?: string | null;
        ingredientCategoryId: string;
      }): string => {
        if (row.ingredientId && row.shoppingItemId) {
          throw new Error("INVALID_ITEM_SOURCE");
        }
        if (!row.ingredientId) {
          if (!row.shoppingItemId) return row.ingredientCategoryId;
          const fromShoppingItem = categoryIdByShoppingItemId.get(row.shoppingItemId);
          if (!fromShoppingItem) throw new Error("SHOPPING_ITEM_NOT_FOUND");
          return fromShoppingItem;
        }
        const fromIngredient = categoryIdByIngredientId.get(row.ingredientId);
        if (!fromIngredient) {
          throw new Error("INGREDIENT_NOT_FOUND");
        }
        return fromIngredient;
      };

      // Compute next position per affected category for new rows. Doing this
      // before any creates lets us batch-insert in one createMany call.
      if (input.itemsToCreate.length > 0) {
        const newCategoryIds = [
          ...new Set(input.itemsToCreate.map((row) => resolveCategoryId(row))),
        ];
        const maxPositions = await tx.shoppingListItem.groupBy({
          by: ["ingredientCategoryId"],
          where: {
            shoppingListId: list.id,
            ingredientCategoryId: { in: newCategoryIds },
          },
          _max: { position: true },
        });
        const nextPositionByCategory = new Map(
          newCategoryIds.map((categoryId) => {
            const found = maxPositions.find(
              (entry) => entry.ingredientCategoryId === categoryId,
            );
            return [categoryId, (found?._max.position ?? -1) + 1] as const;
          }),
        );

        const createPayload: Prisma.ShoppingListItemCreateManyInput[] =
          input.itemsToCreate.map((row) => {
            if (
              row.ingredientId &&
              !groceryIdByIngredientId.has(row.ingredientId)
            ) {
              throw new Error("INGREDIENT_NOT_FOUND");
            }
            const ingredientCategoryId = resolveCategoryId(row);
            const position = nextPositionByCategory.get(ingredientCategoryId) ?? 0;
            // Bump the running counter so multiple new rows in the same
            // category land at distinct positions.
            nextPositionByCategory.set(ingredientCategoryId, position + 1);

            return {
              shoppingListId: list.id,
              groceryIngredientId: row.ingredientId
                ? (groceryIdByIngredientId.get(row.ingredientId) as string)
                : null,
              shoppingItemId: row.shoppingItemId ?? null,
              ingredientCategoryId: row.shoppingItemId
                ? (categoryIdByShoppingItemId.get(row.shoppingItemId) as string)
                : ingredientCategoryId,
              displayLabel: row.displayLabel,
              unitId: row.unitId,
              amount: row.amount,
              additionalInfo: row.additionalInfo,
              substitutionsAllowed: deriveSubstitutionsAllowed(
                row.substitutionNote,
              ),
              substitutionNote: row.substitutionNote,
              purchased: false,
              // User-added rows have no recipe attribution.
              recipeAttribution: null,
              position,
            };
          });

        await tx.shoppingListItem.createMany({ data: createPayload });
      }

      for (const row of input.itemsToUpdate) {
        const existingRow = existingRows.find((candidate) => candidate.id === row.id);
        if (!existingRow) throw new Error("INVALID_ITEM_SELECTION");
        if (
          row.ingredientId &&
          (!groceryIdByIngredientId.has(row.ingredientId) ||
            !categoryIdByIngredientId.has(row.ingredientId))
        ) {
          throw new Error("INGREDIENT_NOT_FOUND");
        }
        if (row.shoppingItemId && !categoryIdByShoppingItemId.has(row.shoppingItemId)) {
          throw new Error("SHOPPING_ITEM_NOT_FOUND");
        }
        if (row.ingredientId && row.shoppingItemId) throw new Error("INVALID_ITEM_SOURCE");

        await tx.shoppingListItem.update({
          where: { id: row.id },
          data: {
            groceryIngredientId: row.ingredientId
              ? (groceryIdByIngredientId.get(row.ingredientId) as string)
              : null,
            shoppingItemId: row.shoppingItemId,
            ingredientCategoryId: row.ingredientId
              ? (categoryIdByIngredientId.get(row.ingredientId) as string)
              : row.shoppingItemId
                ? (categoryIdByShoppingItemId.get(row.shoppingItemId) as string)
              : row.ingredientCategoryId,
            displayLabel: row.displayLabel,
            unitId: row.unitId,
            amount: row.amount,
            additionalInfo: row.additionalInfo,
            substitutionsAllowed: deriveSubstitutionsAllowed(
              row.substitutionNote,
            ),
            substitutionNote: row.substitutionNote,
          },
        });
      }

      return { planId: list.planId };
    },
    { timeout: 15_000 },
  );
}

/** Every grocery list the user has, with its plan dates and item count (Groceries → Past lists). */
export async function getShoppingListHistory(userId: string) {
  const lists = await prisma.shoppingList.findMany({
    where: { plan: { userId } },
    select: {
      planId: true,
      plan: { select: { startDate: true, endDate: true, createdAt: true } },
      _count: { select: { items: true } },
    },
    orderBy: { plan: { createdAt: "desc" } },
  });
  return lists.map((list) => ({
    id: list.planId,
    startDate: list.plan.startDate,
    endDate: list.plan.endDate,
    itemCount: list._count.items,
  }));
}

/**
 * The plan the Groceries tab opens: the newest grocery list's plan, else the newest plan.
 * Shared by `/groceries/current` and the groceries header so both agree on the tab root.
 */
export async function getCurrentGroceriesPlanId(userId: string, newestPlanId: string | null) {
  const newestList = await prisma.shoppingList.findFirst({
    where: { plan: { userId } },
    orderBy: { createdAt: "desc" },
    select: { planId: true },
  });
  return newestList?.planId ?? newestPlanId;
}
