import { beforeEach, describe, expect, it, vi } from "vitest";
import { createShoppingItemAction, deleteShoppingItemAction, updateShoppingItemAction } from "./shopping-item-actions";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  createShoppingItem: vi.fn(),
  updateShoppingItem: vi.fn(),
  deleteShoppingItem: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({ requireUser: mocks.requireUser }));
vi.mock("@/lib/db/shopping-items", () => ({
  createShoppingItem: mocks.createShoppingItem,
  updateShoppingItem: mocks.updateShoppingItem,
  deleteShoppingItem: mocks.deleteShoppingItem,
}));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

const input = { name: "Soap", categoryId: "cleaning" };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.requireUser.mockResolvedValue({ id: "owner", isAdmin: false });
});

describe("shopping item actions", () => {
  it.each(["public", "global"])("allows admin %s creation without passing visibility to Prisma", async (visibility) => {
    mocks.requireUser.mockResolvedValue({ id: "owner", isAdmin: true });
    await createShoppingItemAction({ ...input, visibility });
    expect(mocks.redirect).toHaveBeenCalledWith("/catalog?view=shopping-items&toast=shoppingItemCreated");
    expect(mocks.createShoppingItem).toHaveBeenCalledWith(null, expect.objectContaining(input));
    expect(mocks.createShoppingItem.mock.calls[0][1]).not.toHaveProperty("visibility");
  });

  it.each([undefined, "private", "public", "global"])("forces non-admin creation private (%s)", async (visibility) => {
    await createShoppingItemAction({ ...input, visibility });
    expect(mocks.createShoppingItem).toHaveBeenCalledWith("owner", expect.objectContaining(input));
    expect(mocks.createShoppingItem.mock.calls[0][1]).not.toHaveProperty("visibility");
  });

  it("keeps admin creation private by default", async () => {
    mocks.requireUser.mockResolvedValue({ id: "owner", isAdmin: true });
    await createShoppingItemAction(input);
    expect(mocks.createShoppingItem).toHaveBeenCalledWith("owner", expect.any(Object));
  });

  it.each([false, true])("passes trusted admin status to update and delete (%s)", async (isAdmin) => {
    mocks.requireUser.mockResolvedValue({ id: "owner", isAdmin });
    await updateShoppingItemAction({ ...input, shoppingItemId: "soap", visibility: "public", isAdmin: true, userId: null });
    await deleteShoppingItemAction({ shoppingItemId: "soap", isAdmin: true });
    expect(mocks.updateShoppingItem).toHaveBeenCalledWith("owner", "soap", expect.objectContaining(input), isAdmin);
    const data = mocks.updateShoppingItem.mock.calls[0][2];
    expect(data).not.toHaveProperty("visibility");
    expect(data).not.toHaveProperty("userId");
    expect(data).not.toHaveProperty("isAdmin");
    expect(mocks.deleteShoppingItem).toHaveBeenCalledWith("owner", "soap", isAdmin);
    expect(mocks.redirect).toHaveBeenCalledWith("/catalog?view=shopping-items&toast=shoppingItemUpdated");
  });

  it("rejects invalid visibility before writing", async () => {
    expect(await createShoppingItemAction({ ...input, visibility: "everyone" })).toMatchObject({ type: "error" });
    expect(mocks.createShoppingItem).not.toHaveBeenCalled();
  });

  it("reports denied public mutations without exposing the item", async () => {
    mocks.updateShoppingItem.mockRejectedValue(new Error("SHOPPING_ITEM_NOT_FOUND"));
    mocks.deleteShoppingItem.mockRejectedValue(new Error("SHOPPING_ITEM_NOT_FOUND"));
    const expected = { type: "error", message: "Shopping item no longer exists" };
    expect(await updateShoppingItemAction({ ...input, shoppingItemId: "soap" })).toEqual(expected);
    expect(await deleteShoppingItemAction({ shoppingItemId: "soap" })).toEqual(expected);
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});
