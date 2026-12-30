import { beforeEach, expect, it, vi } from "vitest";
import { copyGroceryListAction } from "./ingredient-list-actions";

const mocks = vi.hoisted(() => ({ copy: vi.fn(), requireUser: vi.fn(), revalidate: vi.fn() }));
vi.mock("@/lib/db/ingredient-lists", () => ({ copyGroceryListToIngredientList: mocks.copy }));
vi.mock("@/lib/auth/session", () => ({ requireUser: mocks.requireUser }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.requireUser.mockResolvedValue({ id: "owner" });
});

it("validates and scopes copies to the authenticated user", async () => {
  expect((await copyGroceryListAction({ planId: "", name: "x" })).type).toBe("error");
  expect((await copyGroceryListAction({ planId: "p", name: "x".repeat(61) })).type).toBe("error");
  expect(mocks.copy).not.toHaveBeenCalled();
  mocks.copy.mockResolvedValue({ id: "saved" });
  expect(await copyGroceryListAction({ planId: "p", name: " Weekly ", userId: "other" })).toEqual({ type: "success", listId: "saved" });
  expect(mocks.copy).toHaveBeenCalledWith({ userId: "owner", planId: "p", name: "Weekly" });
});

it("returns duplicate and generic failures without revalidating", async () => {
  mocks.copy.mockRejectedValueOnce(new Error("INGREDIENT_LIST_NAME_TAKEN"));
  expect(await copyGroceryListAction({ planId: "p", name: "Weekly" })).toEqual({ type: "error", code: "duplicate_name", message: "You already have a list called Weekly" });
  mocks.copy.mockRejectedValueOnce(new Error("SHOPPING_LIST_NOT_FOUND"));
  expect(await copyGroceryListAction({ planId: "p", name: "Weekly" })).toEqual({ type: "error", message: "Could not save list. Try again." });
  expect(mocks.revalidate).not.toHaveBeenCalled();
});
