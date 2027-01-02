import { describe, expect, it, vi } from "vitest";
import { prisma } from "./index";
import { clearLogSlotForDate, duplicateLogMeal, removeLogMeal, saveLogMeal } from "./logs";
import { saveLogMealSchema } from "@/lib/validations/log";

vi.mock("./index", () => ({ prisma: { $transaction: vi.fn() } }));

const input = { familyMemberId: "member", dateKey: "2026-03-17", mealType: "LUNCH" as const, kind: "CUSTOM" as const, sourceRecipeId: null, planSlotId: null, customName: null, ingredients: [] };

describe("meal writes", () => {
  it("validates dates, meal identities, and ingredient amounts", () => {
    expect(saveLogMealSchema.safeParse({ ...input, dateKey: "2026-02-30" }).success).toBe(false);
    expect(saveLogMealSchema.safeParse({ ...input, sourceRecipeId: "recipe" }).success).toBe(false);
    expect(saveLogMealSchema.safeParse({ ...input, ingredients: [{ ingredientId: "i", unitId: "g", amount: 0 }] }).success).toBe(false);
    const draft = { id: "draft", values: { name: "Food", calories: 1, fats: 2, carbs: 3, proteins: 4 } };
    expect(saveLogMealSchema.safeParse({ ...input, draftIngredients: [draft] }).success).toBe(false);
    expect(saveLogMealSchema.safeParse({ ...input, ingredients: [{ ingredientId: "draft", unitId: "g", amount: 1 }], draftIngredients: [draft, draft] }).success).toBe(false);
    expect(saveLogMealSchema.safeParse({ ...input, ingredients: [{ ingredientId: "draft", unitId: "g", amount: 1 }], draftIngredients: [{ ...draft, values: { ...draft.values, calories: -1 } }] }).success).toBe(false);
  });

  it("creates referenced drafts and meal rows in the same transaction", async () => {
    const tx = {
      $queryRaw: vi.fn(),
      familyMember: { findFirst: vi.fn().mockResolvedValue({ id: "member" }) },
      logEntry: { findMany: vi.fn().mockResolvedValue([{ logId: "log" }]), upsert: vi.fn().mockResolvedValue({ id: "entry" }) },
      unit: { findMany: vi.fn().mockResolvedValue([{ id: "g", name: "g" }, { id: "ml", name: "ml" }]) },
      ingredient: { findMany: vi.fn().mockResolvedValue([]), create: vi.fn().mockResolvedValue({ id: "created" }) },
      logEntryRecipe: { aggregate: vi.fn().mockResolvedValue({ _max: { position: null } }), create: vi.fn().mockResolvedValue({ id: "meal" }) },
      logIngredient: { createMany: vi.fn() },
    };
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (callback) => (callback as (tx: unknown) => Promise<unknown>)(tx));
    const meal = { ...input, ingredients: [{ ingredientId: "draft", unitId: "g", amount: 50 }], draftIngredients: [{ id: "draft", values: { name: "Food", calories: 1, fats: 2, carbs: 3, proteins: 4 } }] };
    await saveLogMeal("user", meal);
    expect(tx.ingredient.create).toHaveBeenCalledOnce();
    expect(tx.logIngredient.createMany).toHaveBeenCalledWith({ data: [{ ingredientId: "created", unitId: "g", amount: 50, entryId: "entry", entryRecipeId: "meal" }] });
    tx.logIngredient.createMany.mockRejectedValueOnce(new Error("write failed"));
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (callback) => (callback as (tx: unknown) => Promise<unknown>)(tx));
    await expect(saveLogMeal("user", meal)).rejects.toThrow("write failed");
  });

  it("rejects ingredients belonging to another user before creating the meal", async () => {
    const tx = {
      $queryRaw: vi.fn(),
      familyMember: { findFirst: vi.fn().mockResolvedValue({ id: "member" }) },
      logEntry: { findMany: vi.fn().mockResolvedValue([{ logId: "log" }]), upsert: vi.fn().mockResolvedValue({ id: "entry" }) },
      ingredient: { findMany: vi.fn().mockResolvedValue([]) },
      logEntryRecipe: { create: vi.fn() },
    };
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (callback) => (callback as (tx: unknown) => Promise<unknown>)(tx));
    await expect(saveLogMeal("user", { ...input, ingredients: [{ ingredientId: "private", unitId: "g", amount: 1 }] })).rejects.toThrow("INGREDIENT_NOT_FOUND");
    expect(tx.logEntryRecipe.create).not.toHaveBeenCalled();
  });

  it.each([
    { kind: "RECIPE" as const, sourceRecipeId: "recipe", customName: null },
    { kind: "CUSTOM" as const, sourceRecipeId: null, customName: "Planned lunch" },
  ])("appends a planned $kind meal without deleting existing meals or ingredients", async (meal) => {
    const tx = {
      $queryRaw: vi.fn(),
      familyMember: { findFirst: vi.fn().mockResolvedValue({ id: "member" }) },
      logEntry: { findMany: vi.fn().mockResolvedValue([{ logId: "log" }]), upsert: vi.fn().mockResolvedValue({ id: "entry" }) },
      recipe: { findFirst: vi.fn().mockResolvedValue({ id: "recipe" }) },
      ingredient: { findMany: vi.fn().mockResolvedValue([{ id: "food", logOnly: false, logIngredients: [], unitConversions: [{ unitId: "g" }] }]) },
      planSlot: { findFirst: vi.fn()
        .mockResolvedValueOnce({ id: "slot", recipeId: meal.sourceRecipeId, customName: meal.customName })
        .mockResolvedValueOnce({ id: "slot", planId: "plan" })
        .mockResolvedValueOnce({ id: "slot", used: false }) },
      logEntryRecipe: {
        findFirst: vi.fn().mockResolvedValue(null),
        aggregate: vi.fn().mockResolvedValue({ _max: { position: 2 } }),
        create: vi.fn().mockResolvedValue({ id: "new-meal" }),
        deleteMany: vi.fn(),
      },
      logIngredient: { createMany: vi.fn(), deleteMany: vi.fn() },
    };
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (callback) => (callback as (tx: unknown) => Promise<unknown>)(tx));

    await expect(saveLogMeal("user", { ...input, ...meal, planSlotId: "slot", ingredients: [{ ingredientId: "food", unitId: "g", amount: 50 }] })).resolves.toEqual({ logId: "log", entryId: "entry", mealId: "new-meal" });
    expect(tx.logEntryRecipe.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ entryId: "entry", position: 3, planSlotId: "slot", kind: meal.kind }) }));
    expect(tx.logIngredient.createMany).toHaveBeenCalledWith({ data: [{ entryId: "entry", entryRecipeId: "new-meal", ingredientId: "food", unitId: "g", amount: 50 }] });
    expect(tx.logEntryRecipe.deleteMany).not.toHaveBeenCalled();
    expect(tx.logIngredient.deleteMany).not.toHaveBeenCalled();
  });

  it("rejects a planned meal that is not owned by the user", async () => {
    const tx = {
      $queryRaw: vi.fn(),
      familyMember: { findFirst: vi.fn().mockResolvedValue({ id: "member" }) },
      logEntry: { findMany: vi.fn().mockResolvedValue([{ logId: "log" }]), upsert: vi.fn().mockResolvedValue({ id: "entry" }) },
      ingredient: { findMany: vi.fn().mockResolvedValue([]) },
      planSlot: { findFirst: vi.fn().mockResolvedValue(null) },
      logEntryRecipe: { create: vi.fn() },
    };
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (callback) => (callback as (tx: unknown) => Promise<unknown>)(tx));
    await expect(saveLogMeal("user", { ...input, planSlotId: "other-slot", customName: "Lunch" })).rejects.toThrow("PLAN_SLOT_NOT_FOUND");
    expect(tx.planSlot.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "other-slot", plan: { userId: "user" } } }));
    expect(tx.logEntryRecipe.create).not.toHaveBeenCalled();
  });

  it("matches a new recipe to the oldest unlinked slot for the member", async () => {
    const tx = {
      $queryRaw: vi.fn(),
      familyMember: { findFirst: vi.fn().mockResolvedValue({ id: "member" }) },
      logEntry: { findMany: vi.fn().mockResolvedValue([{ logId: "log" }]), upsert: vi.fn().mockResolvedValue({ id: "entry" }) },
      recipe: { findFirst: vi.fn().mockResolvedValue({ id: "recipe" }) },
      ingredient: { findMany: vi.fn().mockResolvedValue([]) },
      plan: { findFirst: vi.fn().mockResolvedValue({ id: "plan" }) },
      planSlot: { findFirst: vi.fn().mockResolvedValue({ id: "oldest-available" }) },
      logEntryRecipe: { findMany: vi.fn().mockResolvedValue([{ planSlotId: "already-linked" }]), aggregate: vi.fn().mockResolvedValue({ _max: { position: null } }), create: vi.fn().mockResolvedValue({ id: "meal" }) },
    };
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (callback) => (callback as (tx: unknown) => Promise<unknown>)(tx));
    await saveLogMeal("user", { ...input, kind: "RECIPE", sourceRecipeId: "recipe" });
    expect(tx.logEntryRecipe.findMany).toHaveBeenCalledWith({ where: { planSlot: { planId: "plan" }, entry: { familyMemberId: "member" } }, select: { planSlotId: true } });
    expect(tx.planSlot.findFirst).toHaveBeenCalledWith({ where: { planId: "plan", recipeId: "recipe", used: false, id: { notIn: ["already-linked"] } }, orderBy: [{ date: "asc" }, { mealType: "asc" }, { id: "asc" }], select: { id: true } });
    expect(tx.logEntryRecipe.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ planSlotId: "oldest-available" }) }));
  });

  it.each(["no plan", "no slot", "snack", "custom"])("leaves the slot unlinked for %s", async (scenario) => {
    const tx = {
      $queryRaw: vi.fn(),
      familyMember: { findFirst: vi.fn().mockResolvedValue({ id: "member" }) },
      logEntry: { findMany: vi.fn().mockResolvedValue([{ logId: "log" }]), upsert: vi.fn().mockResolvedValue({ id: "entry" }) },
      recipe: { findFirst: vi.fn().mockResolvedValue({ id: "recipe" }) },
      ingredient: { findMany: vi.fn().mockResolvedValue([]) },
      plan: { findFirst: vi.fn().mockResolvedValue(scenario === "no plan" ? null : { id: "plan" }) },
      planSlot: { findFirst: vi.fn().mockResolvedValue(null) },
      logEntryRecipe: { findMany: vi.fn().mockResolvedValue([]), aggregate: vi.fn().mockResolvedValue({ _max: { position: null } }), create: vi.fn().mockResolvedValue({ id: "meal" }) },
    };
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (callback) => (callback as (tx: unknown) => Promise<unknown>)(tx));
    await saveLogMeal("user", scenario === "custom" ? { ...input, customName: "Planned lunch" } : { ...input, kind: "RECIPE", sourceRecipeId: "recipe", mealType: scenario === "snack" ? "SNACK" : "LUNCH" });
    expect(tx.logEntryRecipe.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ planSlotId: null }) }));
    if (scenario === "custom" || scenario === "snack") expect(tx.plan.findFirst).not.toHaveBeenCalled();
  });

  it("updates an existing recipe without rematching its slot", async () => {
    const tx = {
      $queryRaw: vi.fn(),
      familyMember: { findFirst: vi.fn().mockResolvedValue({ id: "member" }) },
      logEntry: { findMany: vi.fn().mockResolvedValue([{ logId: "log" }]), upsert: vi.fn().mockResolvedValue({ id: "entry" }) },
      ingredient: { findMany: vi.fn().mockResolvedValue([]) },
      logEntryRecipe: { findFirst: vi.fn().mockResolvedValue({ id: "meal", entryId: "entry", kind: "RECIPE", sourceRecipeId: "recipe", planSlotId: null, ingredients: [] }), update: vi.fn(), create: vi.fn() },
      logIngredient: { deleteMany: vi.fn() },
    };
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (callback) => (callback as (tx: unknown) => Promise<unknown>)(tx));
    await saveLogMeal("user", { ...input, mealId: "meal", kind: "RECIPE", sourceRecipeId: "recipe" });
    expect(tx.logEntryRecipe.update).toHaveBeenCalledWith({ where: { id: "meal" }, data: { customName: null } });
    expect(tx.logEntryRecipe.create).not.toHaveBeenCalled();
  });

  describe("changing a saved meal's identity", () => {
    const saved = (overrides: Record<string, unknown>) => ({ id: "meal", entryId: "entry", kind: "RECIPE", sourceRecipeId: "recipe", planSlotId: "slot", ingredients: [], ...overrides });
    const txFor = (meal: Record<string, unknown>, recipeFound = true) => ({
      $queryRaw: vi.fn(),
      familyMember: { findFirst: vi.fn().mockResolvedValue({ id: "member" }) },
      logEntry: { findMany: vi.fn().mockResolvedValue([{ logId: "log" }]), upsert: vi.fn().mockResolvedValue({ id: "entry" }) },
      recipe: { findFirst: vi.fn().mockResolvedValue(recipeFound ? { id: "other" } : null) },
      ingredient: { findMany: vi.fn().mockResolvedValue([{ id: "food", logOnly: false, logIngredients: [], unitConversions: [{ unitId: "g" }] }]), deleteMany: vi.fn() },
      logEntryRecipe: { findFirst: vi.fn().mockResolvedValue(meal), update: vi.fn(), create: vi.fn() },
      logIngredient: { deleteMany: vi.fn(), createMany: vi.fn() },
    });
    const run = (tx: ReturnType<typeof txFor>, change: Record<string, unknown>) => {
      vi.mocked(prisma.$transaction).mockImplementationOnce(async (callback) => (callback as (tx: unknown) => Promise<unknown>)(tx));
      return saveLogMeal("user", { ...input, mealId: "meal", ingredients: [{ ingredientId: "food", unitId: "g", amount: 50 }], ...change });
    };

    it("switches a recipe meal to another recipe in place and unlinks it from the plan", async () => {
      const tx = txFor(saved({}));
      await expect(run(tx, { kind: "RECIPE", sourceRecipeId: "other" })).resolves.toEqual({ logId: "log", entryId: "entry", mealId: "meal" });
      expect(tx.recipe.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ id: "other", userId: "user" }) }));
      expect(tx.logEntryRecipe.update).toHaveBeenCalledWith({ where: { id: "meal" }, data: { kind: "RECIPE", sourceRecipeId: "other", planSlotId: null, customName: null } });
      expect(tx.logEntryRecipe.create).not.toHaveBeenCalled();
      expect(tx.logIngredient.deleteMany).toHaveBeenCalledWith({ where: { entryRecipeId: "meal" } });
      expect(tx.logIngredient.createMany).toHaveBeenCalledWith({ data: [{ entryId: "entry", entryRecipeId: "meal", ingredientId: "food", unitId: "g", amount: 50 }] });
    });

    it("turns a recipe meal into a custom meal in place, keeping its name and dropping the plan link", async () => {
      const tx = txFor(saved({}));
      await run(tx, { kind: "CUSTOM", sourceRecipeId: null, customName: "Skyr with honey" });
      expect(tx.logEntryRecipe.update).toHaveBeenCalledWith({ where: { id: "meal" }, data: { kind: "CUSTOM", sourceRecipeId: null, planSlotId: null, customName: "Skyr with honey" } });
    });

    it("turns a custom meal into a recipe meal in place and clears its name", async () => {
      const tx = txFor(saved({ kind: "CUSTOM", sourceRecipeId: null, planSlotId: null, customName: "Old name" }));
      await run(tx, { kind: "RECIPE", sourceRecipeId: "other" });
      expect(tx.logEntryRecipe.update).toHaveBeenCalledWith({ where: { id: "meal" }, data: { kind: "RECIPE", sourceRecipeId: "other", planSlotId: null, customName: null } });
    });

    it("still refuses a recipe the user does not own", async () => {
      const tx = txFor(saved({}), false);
      await expect(run(tx, { kind: "RECIPE", sourceRecipeId: "other" })).rejects.toThrow("RECIPE_NOT_FOUND");
      expect(tx.logEntryRecipe.update).not.toHaveBeenCalled();
    });

    it("keeps the plan link when the recipe and kind are unchanged", async () => {
      const tx = txFor(saved({}));
      await run(tx, { kind: "RECIPE", sourceRecipeId: "recipe", planSlotId: "slot" });
      expect(tx.logEntryRecipe.update).toHaveBeenCalledWith({ where: { id: "meal" }, data: { customName: null } });
    });
  });

  it("removes only an owned meal and cleans up its unreferenced log-only ingredients", async () => {
    const tx = {
      $queryRaw: vi.fn(),
      logEntryRecipe: { findFirst: vi.fn().mockResolvedValue({ id: "meal", entry: { logId: "log" }, ingredients: [{ ingredientId: "one" }] }), delete: vi.fn() },
      ingredient: { deleteMany: vi.fn() },
    };
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (callback) => (callback as (tx: unknown) => Promise<unknown>)(tx));
    await expect(removeLogMeal("user", { mealId: "meal", familyMemberId: "member" })).resolves.toEqual({ logId: "log" });
    expect(tx.logEntryRecipe.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ entry: { familyMemberId: "member", familyMember: { userId: "user" }, log: { userId: "user" } } }) }));
    expect(tx.ingredient.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ["one"] }, userId: "user", logOnly: true, logIngredients: { none: {} } } });
  });

  it("cleans up log-only ingredients when explicitly clearing a whole slot", async () => {
    const tx = {
      $queryRaw: vi.fn(),
      logEntry: { findFirst: vi.fn().mockResolvedValue({ id: "entry" }) },
      logIngredient: { findMany: vi.fn().mockResolvedValue([{ ingredientId: "one" }, { ingredientId: "catalog" }]), deleteMany: vi.fn() },
      logEntryRecipe: { deleteMany: vi.fn() },
      ingredient: { deleteMany: vi.fn() },
    };
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (callback) => (callback as (tx: unknown) => Promise<unknown>)(tx));
    await clearLogSlotForDate("user", { familyMemberId: "member", dateKey: "2026-03-17", mealType: "LUNCH" });
    expect(tx.ingredient.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ["one", "catalog"] }, userId: "user", logOnly: true, logIngredients: { none: {} } } });
  });

  it("rejects duplication of an unowned meal", async () => {
    const tx = { $queryRaw: vi.fn(), logEntryRecipe: { findFirst: vi.fn().mockResolvedValue(null) } };
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (callback) => (callback as (tx: unknown) => Promise<unknown>)(tx));
    await expect(duplicateLogMeal("user", { mealId: "other", familyMemberId: "member", targetDateKey: "2026-03-18", targetMealType: "DINNER" })).rejects.toThrow("MEAL_NOT_FOUND");
  });

  it("duplicates log-only ingredients independently and retains catalog references", async () => {
    const ingredient = { id: "one", logOnly: true, name: "Snack", slug: "snack", calories: 10, proteins: 1, fats: 2, carbs: 3, defaultUnitId: "g", unitConversions: [{ unitId: "g", gramsPerUnit: 1 }, { unitId: "ml", gramsPerUnit: 1 }] };
    const tx = {
      $queryRaw: vi.fn(),
      familyMember: { findFirst: vi.fn().mockResolvedValue({ id: "member" }) },
      logEntry: { findMany: vi.fn().mockResolvedValue([{ logId: "log" }]), upsert: vi.fn().mockResolvedValue({ id: "target" }) },
      logEntryRecipe: {
        findFirst: vi.fn().mockResolvedValue({ id: "meal", kind: "CUSTOM", sourceRecipeId: null, customName: "Lunch", ingredients: [{ ingredientId: "one", ingredient, unitId: "g", amount: 50 }, { ingredientId: "catalog", ingredient: { logOnly: false }, unitId: "g", amount: 10 }] }),
        aggregate: vi.fn().mockResolvedValue({ _max: { position: 2 } }),
        create: vi.fn().mockResolvedValue({ id: "copy" }),
      },
      ingredient: { create: vi.fn().mockResolvedValue({ id: "copy-ingredient" }) },
      logIngredient: { create: vi.fn() },
    };
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (callback) => (callback as (tx: unknown) => Promise<unknown>)(tx));
    await expect(duplicateLogMeal("user", { mealId: "meal", familyMemberId: "member", targetDateKey: "2026-03-18", targetMealType: "DINNER" })).resolves.toEqual({ logId: "log", entryId: "target", mealId: "copy" });
    expect(tx.logEntryRecipe.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ position: 3, customName: "Lunch" }) }));
    expect(tx.ingredient.create).toHaveBeenCalledOnce();
    expect(tx.logIngredient.create).toHaveBeenCalledWith({ data: { entryId: "target", entryRecipeId: "copy", ingredientId: "copy-ingredient", unitId: "g", amount: 50 } });
    expect(tx.logIngredient.create).toHaveBeenCalledWith({ data: { entryId: "target", entryRecipeId: "copy", ingredientId: "catalog", unitId: "g", amount: 10 } });
  });
});
