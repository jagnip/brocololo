import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createRecipeShareAction,
  getActiveRecipeShareAction,
  revokeRecipeShareAction,
} from "./recipe-share-actions";

vi.mock("@/lib/auth/session", () => ({
  requireUser: vi.fn().mockResolvedValue({ id: "user-1", clerkId: "clerk-1" }),
}));

vi.mock("@/lib/app-origin", () => ({
  getAppOrigin: vi.fn().mockResolvedValue("https://app.example.com"),
}));

vi.mock("@/lib/db/recipe-share", () => ({
  createRecipeShare: vi.fn(),
  getActiveRecipeShare: vi.fn(),
  revokeRecipeShare: vi.fn(),
}));

import {
  createRecipeShare,
  getActiveRecipeShare,
  revokeRecipeShare,
} from "@/lib/db/recipe-share";

describe("getActiveRecipeShareAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the public url of the live link", async () => {
    vi.mocked(getActiveRecipeShare).mockResolvedValue({ id: "share-1", token: "abc123" });

    const result = await getActiveRecipeShareAction("recipe-1");

    expect(result).toEqual({
      type: "success",
      url: "https://app.example.com/share/recipes/abc123",
    });
    // Ownership is decided by the signed-in user, never by anything the client sends.
    expect(getActiveRecipeShare).toHaveBeenCalledWith("user-1", "recipe-1");
  });

  it("says there is no link when the recipe isn't shared", async () => {
    vi.mocked(getActiveRecipeShare).mockResolvedValue(null);

    expect(await getActiveRecipeShareAction("recipe-1")).toEqual({ type: "none" });
  });

  it("returns a reload message when the lookup fails", async () => {
    vi.mocked(getActiveRecipeShare).mockRejectedValue(new Error("db down"));

    expect(await getActiveRecipeShareAction("recipe-1")).toEqual({
      type: "error",
      message: "Couldn't load the share link. Reload and try again.",
    });
  });
});

describe("createRecipeShareAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the public url of the new link", async () => {
    vi.mocked(createRecipeShare).mockResolvedValue({ ok: true, token: "abc123", shareId: "share-1" });

    const result = await createRecipeShareAction("recipe-1");

    expect(result).toEqual({
      type: "success",
      url: "https://app.example.com/share/recipes/abc123",
    });
    expect(createRecipeShare).toHaveBeenCalledWith("user-1", "recipe-1");
  });

  it("asks to reload when the recipe can't be found", async () => {
    vi.mocked(createRecipeShare).mockResolvedValue({ ok: false, error: "recipe_not_found" });

    expect(await createRecipeShareAction("recipe-1")).toEqual({
      type: "error",
      message: "Couldn't create link. Reload and try again.",
    });
  });

  it("asks to restore an archived recipe before sharing", async () => {
    vi.mocked(createRecipeShare).mockResolvedValue({ ok: false, error: "recipe_archived" });

    expect(await createRecipeShareAction("recipe-1")).toEqual({
      type: "error",
      message: "Restore this recipe to share it.",
    });
  });

  it("returns a retry message when creating fails", async () => {
    vi.mocked(createRecipeShare).mockRejectedValue(new Error("db down"));

    expect(await createRecipeShareAction("recipe-1")).toEqual({
      type: "error",
      message: "Couldn't create link. Try again.",
    });
  });
});

describe("revokeRecipeShareAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("succeeds when a live link was stopped", async () => {
    vi.mocked(revokeRecipeShare).mockResolvedValue(true);

    expect(await revokeRecipeShareAction("recipe-1")).toEqual({ type: "success" });
    expect(revokeRecipeShare).toHaveBeenCalledWith("user-1", "recipe-1");
  });

  it("asks to reload when there was no live link to stop", async () => {
    vi.mocked(revokeRecipeShare).mockResolvedValue(false);

    expect(await revokeRecipeShareAction("recipe-1")).toEqual({
      type: "error",
      message: "Couldn't stop sharing. Reload and try again.",
    });
  });

  it("returns a retry message when stopping fails", async () => {
    vi.mocked(revokeRecipeShare).mockRejectedValue(new Error("db down"));

    expect(await revokeRecipeShareAction("recipe-1")).toEqual({
      type: "error",
      message: "Couldn't stop sharing. Try again.",
    });
  });
});
