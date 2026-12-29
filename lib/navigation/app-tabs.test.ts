import { describe, expect, it } from "vitest";
import { ROUTES } from "@/lib/constants";
import { resolveAppTab, resolveMobileBack, resolveMobileTitle } from "./app-tabs";

describe("resolveAppTab", () => {
  it.each([
    [ROUTES.planView("p1"), "plan"],
    [ROUTES.planAll, "plan"],
    [ROUTES.planCreate, "plan"],
    [ROUTES.storage, "plan"],
    [ROUTES.log, "log"],
    [ROUTES.groceriesView("p1"), "groceries"],
    [ROUTES.groceriesPast, "groceries"],
    [ROUTES.savedLists, "groceries"],
    [ROUTES.recipes, "recipes"],
    [ROUTES.recipe("soup"), "recipes"],
    [ROUTES.more, "more"],
    [ROUTES.catalog, "more"],
    [ROUTES.ingredientEdit("salt"), "more"],
    [ROUTES.settings, "more"],
  ])("puts %s under the %s tab", (pathname, tab) => {
    expect(resolveAppTab(pathname)).toBe(tab);
  });

  it("does not match routes that only share a prefix", () => {
    expect(resolveAppTab("/planner")).toBeNull();
    expect(resolveAppTab("/logout")).toBeNull();
  });
});

describe("resolveMobileBack", () => {
  const crumbs = [
    { label: "Groceries", href: "/groceries/current" },
    { label: "Past lists", href: "/groceries/past" },
    { label: "Dec 21 – Dec 27" },
  ];

  it("steps back to the nearest linked breadcrumb ancestor", () => {
    expect(resolveMobileBack(crumbs, undefined)).toEqual({ label: "Past lists", href: "/groceries/past" });
  });

  it("skips unlinked ancestors", () => {
    expect(
      resolveMobileBack([{ label: "Root", href: "/root" }, { label: "Middle" }, { label: "Leaf" }], undefined),
    ).toEqual({ label: "Root", href: "/root" });
  });

  it("treats an explicit null as a tab root and an explicit target as an override", () => {
    expect(resolveMobileBack(crumbs, null)).toBeNull();
    expect(resolveMobileBack([{ label: "Catalog" }], { label: "More", href: "/more" })).toEqual({ label: "More", href: "/more" });
  });

  it("has no back target for single-crumb pages", () => {
    expect(resolveMobileBack([{ label: "Log" }], undefined)).toBeNull();
    expect(resolveMobileBack(undefined, undefined)).toBeNull();
  });
});

describe("resolveMobileTitle", () => {
  it("uses the breadcrumb leaf unless a title is given", () => {
    expect(resolveMobileTitle([{ label: "Meal plan", href: "/plan" }, { label: "Dec 28 – Jan 3" }], undefined)).toBe("Dec 28 – Jan 3");
    expect(resolveMobileTitle(undefined, "Saved lists")).toBe("Saved lists");
    expect(resolveMobileTitle(undefined, undefined)).toBeNull();
  });
});
