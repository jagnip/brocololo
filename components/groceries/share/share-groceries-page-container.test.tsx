import { beforeEach, describe, expect, it, vi } from "vitest";
import { getShareGroceriesMetadata } from "./share-groceries-page-container";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

vi.mock("@/lib/app-origin", () => ({
  getAppOrigin: async () => "https://app.example.com",
}));

vi.mock("@/lib/db/shopping-list-share", () => ({
  resolvePublicShare: vi.fn(),
}));

vi.mock("@/lib/db/shopping-list", () => ({
  getShoppingListById: vi.fn(),
}));

import { getShoppingListById } from "@/lib/db/shopping-list";
import { resolvePublicShare } from "@/lib/db/shopping-list-share";

describe("getShareGroceriesMetadata", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(resolvePublicShare).mockResolvedValue({
      shoppingListId: "list-1",
      planStartDate: new Date("2027-12-12T00:00:00.000Z"),
      planEndDate: new Date("2027-12-18T00:00:00.000Z"),
    } as never);
    vi.mocked(getShoppingListById).mockResolvedValue({ id: "list-1", items: [{ id: "i1" }] } as never);
  });

  it("titles the preview Grocery list and describes it with the plan's dates", async () => {
    const metadata = await getShareGroceriesMetadata("tok");

    expect(metadata.title).toBe("Grocery list");
    expect(metadata.description).toBe("12–18 Dec");
    expect(metadata.openGraph).toMatchObject({
      title: "Grocery list",
      description: "12–18 Dec",
      siteName: "Turniply",
      images: [{ url: "https://app.example.com/share-preview.png" }],
    });
  });

  it("keeps the page out of search results and Referer headers", async () => {
    const metadata = await getShareGroceriesMetadata("tok");

    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(metadata.referrer).toBe("no-referrer");
  });

  it("stays empty for a stopped or unknown link", async () => {
    vi.mocked(resolvePublicShare).mockResolvedValue(null);

    const metadata = await getShareGroceriesMetadata("gone");

    expect(metadata.title).toBeUndefined();
    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(getShoppingListById).not.toHaveBeenCalled();
  });

  it("stays empty when the list has no items, like the page itself", async () => {
    vi.mocked(getShoppingListById).mockResolvedValue({ id: "list-1", items: [] } as never);

    const metadata = await getShareGroceriesMetadata("tok");

    expect(metadata.title).toBeUndefined();
  });
});
