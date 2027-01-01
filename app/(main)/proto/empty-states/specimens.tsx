// PROTOTYPE — every live empty state in the app, with its current markup copied verbatim from source.
// Links are rendered as plain Buttons so the audit page doesn't navigate. Delete with /proto/empty-states.
import type { ReactNode } from "react";
import {
  Archive,
  CalendarSearch,
  CalendarX,
  Carrot,
  CheckCheck,
  ChefHat,
  Coffee,
  CookingPot,
  History,
  List,
  NotebookPen,
  Refrigerator,
  SearchX,
  ShoppingBasket,
  UtensilsCrossed,
} from "lucide-react";
import { IngredientIcon } from "@/components/ingredient-icon";
import { Button } from "@/components/ui/button";
import type { EmptyContent, Size } from "./directions";

export type Kind = "first-use" | "no-match" | "completion" | "blocked";

export type Context =
  | { type: "page" }
  | { type: "filters"; query: string; showBought?: boolean }
  | { type: "section"; heading: string }
  | { type: "column"; heading: string }
  | { type: "dialog"; title: string; heading?: string };

export type Specimen = {
  id: string;
  name: string;
  route: string;
  source: string;
  kind: Kind;
  size: Size;
  context: Context;
  current: () => ReactNode;
  issues: string[];
  proposal: EmptyContent;
};

const sausage = <IngredientIcon icon="sausage.svg" name="" size={28} />;

export const SPECIMENS: Specimen[] = [
  // ─── Page: the empty state is the page's whole content ───────────────────────────────
  {
    id: "plan-current",
    name: "Meal plan · no plans",
    route: "/plan/current",
    source: "components/planner/plan-current-empty.tsx:21",
    kind: "first-use",
    size: "page",
    context: { type: "page" },
    current: () => (
      <section className="rounded-lg border border-border bg-card p-6 text-card-foreground shadow-xs">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <UtensilsCrossed className="h-5 w-5 text-muted-foreground" aria-hidden />
            <h1 className="type-h2">No plans yet</h1>
          </div>
          <p className="type-body text-muted-foreground">Create your first plan to start scheduling meals.</p>
          <div>
            <Button type="button">Create new plan</Button>
          </div>
        </div>
      </section>
    ),
    issues: [
      "🟡 risk: solid shadow-xs card with a 20px inline icon. The recipe grid, one tab away, uses the documented dashed composition for the same kind of state.",
      "🔵 nit: h1 with type-h2. DESIGN.md says empty-state titles are type-title and pages have no in-page title.",
      "🔵 nit: \"Create new plan\" here, but the All plans header says \"Create plan\".",
    ],
    proposal: {
      icon: <UtensilsCrossed />,
      title: "No meal plans yet",
      description: "Create a plan to schedule your household's meals.",
      action: { label: "Create plan" },
    },
  },
  {
    id: "groceries-current",
    name: "Groceries · no plans",
    route: "/groceries/current",
    source: "components/planner/plan-current-empty.tsx:21",
    kind: "blocked",
    size: "page",
    context: { type: "page" },
    current: () => (
      <section className="rounded-lg border border-border bg-card p-6 text-card-foreground shadow-xs">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <UtensilsCrossed className="h-5 w-5 text-muted-foreground" aria-hidden />
            <h1 className="type-h2">No plans yet</h1>
          </div>
          <p className="type-body text-muted-foreground">Create your first plan to start scheduling meals.</p>
          <div>
            <Button type="button">Create new plan</Button>
          </div>
        </div>
      </section>
    ),
    issues: [
      "🟡 risk: on Groceries this repeats the Meal plan copy word for word. It never says that grocery lists come from a plan, so the user is told about plans while looking for groceries.",
    ],
    proposal: {
      icon: <ShoppingBasket />,
      title: "No grocery lists yet",
      description: "Grocery lists are generated from a meal plan. Create a plan first.",
      action: { label: "Create plan" },
    },
  },
  {
    id: "all-plans",
    name: "All plans · no plans",
    route: "/plan/all",
    source: "app/(main)/plan/all/page.tsx:37",
    kind: "first-use",
    size: "page",
    context: { type: "page" },
    current: () => (
      <section className="rounded-lg border border-border bg-card p-6 text-card-foreground shadow-xs">
        <div className="flex flex-col gap-3">
          <h2 className="type-title">No plans yet</h2>
          <p className="type-body text-muted-foreground">Create your first plan to start scheduling meals.</p>
          <div>
            <Button type="button">Create new plan</Button>
          </div>
        </div>
      </section>
    ),
    issues: [
      "🟡 risk: same state and copy as Meal plan · no plans, written again inline with different markup: no icon, h2/type-title instead of h1/type-h2.",
      "🔵 nit: the action label differs from the header action on the same screen (\"Create new plan\" vs \"Create plan\").",
    ],
    proposal: {
      icon: <UtensilsCrossed />,
      title: "No meal plans yet",
      description: "Create a plan to schedule your household's meals.",
      action: { label: "Create plan" },
    },
  },
  {
    id: "past-lists",
    name: "Past grocery lists · none",
    route: "/groceries/past",
    source: "app/(main)/groceries/past/page.tsx:32",
    kind: "blocked",
    size: "page",
    context: { type: "page" },
    current: () => (
      <section className="rounded-lg border border-border bg-card p-6 text-card-foreground shadow-xs">
        <div className="flex flex-col gap-3">
          <h2 className="type-title">No grocery lists yet</h2>
          <p className="type-body text-muted-foreground">
            Open a meal plan and choose Generate grocery list from its actions menu.
          </p>
          <div>
            <Button type="button" variant="outline">Go to meal plan</Button>
          </div>
        </div>
      </section>
    ),
    issues: ["🔵 nit: copy and action are right. The surface is the solid inline card, not the documented composition."],
    proposal: {
      icon: <History />,
      title: "No past grocery lists",
      description: "Generate a grocery list from a meal plan's actions menu.",
      action: { label: "Go to meal plan" },
    },
  },
  {
    id: "grocery-plan",
    name: "Grocery list · not generated for this plan",
    route: "/groceries/[planId]",
    source: "app/(main)/groceries/[planId]/page.tsx:41",
    kind: "blocked",
    size: "page",
    context: { type: "page" },
    current: () => (
      <section className="mx-auto max-w-lg space-y-4 rounded-xl border bg-card p-8 text-center">
        <h1 className="type-h1 text-balance">No grocery list yet</h1>
        <p className="type-body text-muted-foreground">
          Generate a list from your meal plan: open the plan and choose &quot;Generate grocery list&quot; from its actions menu.
        </p>
        <Button type="button">Go to plan</Button>
      </section>
    ),
    issues: [
      "🟡 risk: the only type-h1 in the app. type-h1 isn't in DESIGN.md's typography roles, and the validator doesn't flag it.",
      "🔵 nit: a third page-level surface: solid, centered, max-w-lg, p-8.",
    ],
    proposal: {
      icon: <ShoppingBasket />,
      title: "No grocery list for this plan",
      description: "Choose Generate grocery list from the plan's actions menu.",
      action: { label: "Go to plan" },
    },
  },
  {
    id: "recipes-first",
    name: "My recipes · Active · none",
    route: "/recipes",
    source: "components/recipes/grid-empty.tsx:26",
    kind: "first-use",
    size: "page",
    context: { type: "page" },
    current: () => (
      <div className="col-span-full flex min-h-[min(320px,50vh)] flex-col items-center justify-center gap-comfort rounded-xl border border-dashed border-border bg-card px-empty-x py-empty-y text-center" role="status">
        <div className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground" aria-hidden>
          {sausage}
        </div>
        <div className="space-y-cozy">
          <p className="type-title text-foreground">No active recipes</p>
          <p className="max-w-sm type-body-relaxed text-muted-foreground">Create a recipe to start your collection.</p>
        </div>
      </div>
    ),
    issues: [
      "🟡 risk: the description tells the user to create a recipe but offers no action. The header has Create recipe, but on mobile it's a docked bar.",
      "🔵 nit: \"No active recipes\" reads like a filter result. A first-use title says \"yet\".",
      "🔵 nit: min-h-[min(320px,50vh)] is an arbitrary value, and no other empty state uses it.",
      "🔵 nit: a coloured ingredient illustration. Every other empty state uses a grey Lucide icon.",
    ],
    proposal: {
      icon: <ChefHat />,
      title: "No recipes yet",
      description: "Create a recipe to start your collection.",
      action: { label: "Create recipe" },
    },
  },
  {
    id: "recipes-archived",
    name: "My recipes · Archived · none",
    route: "/recipes?view=archived",
    source: "components/recipes/grid-empty.tsx:26",
    kind: "first-use",
    size: "page",
    context: { type: "page" },
    current: () => (
      <div className="col-span-full flex min-h-[min(320px,50vh)] flex-col items-center justify-center gap-comfort rounded-xl border border-dashed border-border bg-card px-empty-x py-empty-y text-center" role="status">
        <div className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground" aria-hidden>
          {sausage}
        </div>
        <div className="space-y-cozy">
          <p className="type-title text-foreground">No archived recipes</p>
          <p className="max-w-sm type-body-relaxed text-muted-foreground">Recipes you archive will appear here.</p>
        </div>
      </div>
    ),
    issues: ["✅ Follows the documented composition. Having no action is correct, because you archive from recipe detail."],
    proposal: {
      icon: <Archive />,
      title: "No archived recipes",
      description: "Recipes you archive will appear here.",
    },
  },
  {
    id: "recipes-no-match",
    name: "My recipes · no matches",
    route: "/recipes?q=…",
    source: "components/recipes/grid-empty.tsx:26",
    kind: "no-match",
    size: "page",
    context: { type: "filters", query: "tofu katsu" },
    current: () => (
      <div className="col-span-full flex min-h-[min(320px,50vh)] flex-col items-center justify-center gap-comfort rounded-xl border border-dashed border-border bg-card px-empty-x py-empty-y text-center" role="status">
        <div className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground" aria-hidden>
          {sausage}
        </div>
        <div className="space-y-cozy">
          <p className="type-title text-foreground">No recipes match these filters</p>
          <p className="max-w-sm type-body-relaxed text-muted-foreground">Try changing or clearing your filters.</p>
        </div>
      </div>
    ),
    issues: [
      "🟡 risk: no Clear filters action, although Catalog's identical state has one.",
      "🔵 nit: the sausage icon stays for no-match. Catalog uses SearchX for the same meaning.",
    ],
    proposal: {
      icon: <SearchX />,
      title: "No recipes match these filters",
      description: "Try changing or clearing your filters.",
      action: { label: "Clear filters", variant: "outline" },
    },
  },
  {
    id: "catalog-no-match",
    name: "Catalog · no matches",
    route: "/catalog?q=…",
    source: "components/catalog/catalog-list.tsx:63",
    kind: "no-match",
    size: "page",
    context: { type: "filters", query: "yuzu kosho" },
    current: () => (
      <div role="status" className="flex flex-col items-center justify-center gap-comfort rounded-xl border border-dashed border-border bg-card px-empty-x py-empty-y text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground" aria-hidden="true"><SearchX /></div>
        <div className="space-y-cozy"><p className="type-title text-foreground">Nothing matches</p><p className="type-body-relaxed text-muted-foreground">Try changing or clearing your filters.</p></div>
        <Button variant="outline" type="button">Clear filters</Button>
      </div>
    ),
    issues: [
      "🔵 nit: \"Nothing matches\" is the only no-match title that doesn't name what's missing.",
      "🟡 risk: renders for every empty result, filtered or not. An unfiltered empty catalog would get \"Clear filters\" pointing at the URL it's already on.",
    ],
    proposal: {
      icon: <SearchX />,
      title: "No items match these filters",
      description: "Try changing or clearing your filters.",
      action: { label: "Clear filters", variant: "outline" },
    },
  },
  {
    id: "saved-lists-first",
    name: "Saved lists · none",
    route: "/saved-lists",
    source: "components/groceries/library/saved-lists-manager.tsx:33",
    kind: "first-use",
    size: "page",
    context: { type: "filters", query: "" },
    current: () => (
      <div role="status" className="flex flex-col items-center justify-center gap-comfort rounded-xl border border-dashed border-border bg-card px-empty-x py-empty-y text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground" aria-hidden="true"><List /></div>
        <div className="space-y-cozy"><p className="type-title text-foreground">No saved lists</p><p className="type-body-relaxed text-muted-foreground">Create a list to keep items for later.</p></div>
      </div>
    ),
    issues: [
      "🔵 nit: no action. The header's New list covers this on desktop, but Recipes and Plans differ in whether they repeat it.",
      "🔵 nit: shows a search field over nothing. Search has no use until there's a list.",
    ],
    proposal: {
      icon: <List />,
      title: "No saved lists yet",
      description: "Create a list to keep items you buy often.",
      action: { label: "New list" },
    },
  },
  {
    id: "saved-lists-no-match",
    name: "Saved lists · no matches",
    route: "/saved-lists",
    source: "components/groceries/library/saved-lists-manager.tsx:33",
    kind: "no-match",
    size: "page",
    context: { type: "filters", query: "christmas" },
    current: () => (
      <div role="status" className="flex flex-col items-center justify-center gap-comfort rounded-xl border border-dashed border-border bg-card px-empty-x py-empty-y text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground" aria-hidden="true"><List /></div>
        <div className="space-y-cozy"><p className="type-title text-foreground">No lists match your search</p><p className="type-body-relaxed text-muted-foreground">Try changing or clearing your search.</p></div>
      </div>
    ),
    issues: [
      "🔵 nit: no Clear search action, and it keeps the List icon. Catalog uses SearchX plus an action for the same meaning.",
    ],
    proposal: {
      icon: <SearchX />,
      title: "No lists match your search",
      description: "Try changing or clearing your search.",
      action: { label: "Clear search", variant: "outline" },
    },
  },
  {
    id: "rolling-meals",
    name: "Rolling meals · none",
    route: "/storage",
    source: "components/storage/rolling-meals-ledger.tsx:151",
    kind: "first-use",
    size: "page",
    context: { type: "page" },
    current: () => (
      <div role="status" className="flex flex-col items-center justify-center gap-comfort rounded-xl border border-dashed border-border bg-card px-empty-x py-empty-y text-center"><p className="type-title text-foreground">No rolling meals</p><p className="max-w-sm type-body-relaxed text-muted-foreground">Cooked meals in storage and planned meals you haven&apos;t cooked yet will appear here.</p></div>
    ),
    issues: [
      "🔵 nit: the only dashed page state with no icon circle. It also skips the space-y-cozy text group, so title and description sit gap-comfort apart.",
    ],
    proposal: {
      icon: <Refrigerator />,
      title: "No rolling meals",
      description: "Cooked meals in storage and planned meals you haven't cooked yet will appear here.",
    },
  },
  {
    id: "groceries-all-done",
    name: "Grocery list · everything bought",
    route: "/groceries/[planId]",
    source: "components/groceries/groceries-all-done-state.tsx:4",
    kind: "completion",
    size: "page",
    context: { type: "filters", query: "", showBought: true },
    current: () => (
      <section className="mx-auto max-w-md space-y-2 rounded-xl border border-border bg-card p-8 text-center">
        <h2 className="type-h2 text-balance">You&apos;re all done!</h2>
        <p className="type-body text-muted-foreground">Turn on Show bought to review what you bought.</p>
      </section>
    ),
    issues: [
      "🟡 risk: the only completion state, drawn with a fourth surface (solid, max-w-md, type-h2) and no icon.",
      "🔵 nit: it points at the Show bought switch instead of offering the action itself.",
    ],
    proposal: {
      icon: <CheckCheck />,
      title: "Everything's bought",
      description: "Turn on Show bought to review what you picked up.",
      action: { label: "Show bought", variant: "outline" },
    },
  },
  {
    id: "groceries-no-match",
    name: "Grocery list · no matches",
    route: "/groceries/[planId]?q=…",
    source: "components/groceries/groceries-persisted-list.tsx:274",
    kind: "no-match",
    size: "page",
    context: { type: "filters", query: "saffron", showBought: true },
    current: () => (
      <div role="status" className="type-body text-muted-foreground"><p className="type-title text-foreground">No items match these filters</p><p>Try changing or clearing your filters.</p></div>
    ),
    issues: [
      "🟡 risk: plain text with no surface, no icon and no action. Catalog shows the same copy as a dashed block with Clear filters.",
    ],
    proposal: {
      icon: <SearchX />,
      title: "No items match these filters",
      description: "Try changing or clearing your filters.",
      action: { label: "Clear filters", variant: "outline" },
    },
  },
  {
    id: "saved-list-detail",
    name: "Saved list · no items",
    route: "/saved-lists/[id]",
    source: "components/groceries/library/saved-list-detail.tsx:99",
    kind: "first-use",
    size: "page",
    context: { type: "filters", query: "" },
    current: () => (
      <p role="status" className="type-body text-muted-foreground">No items in this list. Add items to get started.</p>
    ),
    issues: [
      "🟡 risk: first use and no matches share one muted <p>, chosen by a 4-condition ternary. Neither has a title, icon or action.",
    ],
    proposal: {
      icon: <Carrot />,
      title: "No items in this list",
      description: "Add ingredients and shopping items you buy together.",
      action: { label: "Add items" },
    },
  },
  {
    id: "log-range",
    name: "Log · Summary · no entries in range",
    route: "/log?view=summary",
    source: "components/log/log-day-view.tsx:1682",
    kind: "no-match",
    size: "page",
    context: { type: "page" },
    current: () => (
      <section className="rounded-lg border border-border bg-card p-6 space-y-3">
        <h2 className="type-title">No log entries in selected range</h2>
        <p className="type-body text-muted-foreground">Adjust the shared date range or switch family member.</p>
      </section>
    ),
    issues: [
      "🔵 nit: solid left-aligned card with no icon, the same inline card as All plans.",
      "🔵 nit: \"shared date range\" and \"family member\" are leftovers from plan-owned logs. The navigation above says person and date.",
    ],
    proposal: {
      icon: <CalendarSearch />,
      title: "No entries in this range",
      description: "Pick another date range or person.",
    },
  },
  {
    id: "plan-log",
    name: "Plan log · no log for this plan",
    route: "/plan/[planId]?tab=log",
    source: "components/planner/planner-log-shared-shell.tsx:362",
    kind: "blocked",
    size: "page",
    context: { type: "page" },
    current: () => (
      <section className="rounded-lg border border-border bg-card p-6">
        <h2 className="type-h2">No log yet for this plan</h2>
        <p className="type-body text-muted-foreground">A log will appear automatically for newly created plans.</p>
      </section>
    ),
    issues: [
      "🔵 nit: type-h2 title with no gap between title and description, a fifth page-level treatment.",
      "❓ q: plan-owned logs are legacy (Log is independent of a plan). Should this point to Log instead of promising a future log?",
    ],
    proposal: {
      icon: <NotebookPen />,
      title: "No log for this plan",
      description: "Record what each person ate in Log.",
      action: { label: "Open Log", variant: "outline" },
    },
  },

  // ─── Section: one region of a page is empty, under its own heading ──────────────────
  {
    id: "slot-picker",
    name: "Plan slot · recipe picker search",
    route: "/plan/[planId] → slot → Add recipe",
    source: "components/planner/plan-slot-recipe-picker.tsx:135",
    kind: "no-match",
    size: "section",
    context: { type: "dialog", title: "Choose a recipe" },
    current: () => (
      <div className="col-span-full flex min-h-[min(320px,50vh)] flex-col items-center justify-center gap-comfort rounded-xl border border-dashed border-border bg-card px-empty-x py-empty-y text-center" role="status">
        <div className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground" aria-hidden>
          {sausage}
        </div>
        <div className="space-y-cozy">
          <p className="type-title text-foreground">No active recipes</p>
          <p className="max-w-sm type-body-relaxed text-muted-foreground">Create a recipe to start your collection.</p>
        </div>
      </div>
    ),
    issues: [
      "🔴 bug: <RecipeGridEmpty /> is called without hasFilters. A search with no results tells the user they have no recipes and should create one.",
      "🔵 nit: page-sized block (py-empty-y, 50vh) inside a panel body.",
    ],
    proposal: {
      icon: <SearchX />,
      title: "No recipes match your search",
      description: "Try another name or clear the filters.",
      action: { label: "Clear filters", variant: "outline" },
    },
  },
  {
    id: "log-pool-done",
    name: "Log · Planned meals · all logged",
    route: "/log",
    source: "components/log/log-pool.tsx:54",
    kind: "completion",
    size: "section",
    context: { type: "column", heading: "Planned meals" },
    current: () => (
      <div className="rounded-md border border-dashed border-border bg-card p-3 type-caption text-muted-foreground">No planner meals left in pool.</div>
    ),
    issues: [
      "🔵 nit: \"pool\" is internal vocabulary. The heading says Planned meals.",
      "🔵 nit: a sixth dashed size (rounded-md, p-3, caption only).",
    ],
    proposal: {
      icon: <CheckCheck />,
      title: "All planned meals logged",
      description: "Planned meals for this day appear here until you log them.",
    },
  },
  {
    id: "log-pool-no-plan",
    name: "Log · Planned meals · no plan for this day",
    route: "/log",
    source: "components/log/log-pool.tsx:55",
    kind: "blocked",
    size: "section",
    context: { type: "column", heading: "Planned meals" },
    current: () => (
      <div className="rounded-md border border-dashed border-border bg-card p-3 type-caption text-muted-foreground">There is no plan for this day.</div>
    ),
    issues: ["🔵 nit: shares the completion state's markup, so \"nothing left\" and \"never planned\" look identical."],
    proposal: {
      icon: <CalendarX />,
      title: "No meals planned for this day",
      description: "Planned meals show up here as suggestions to log.",
    },
  },
  {
    id: "library-no-lists",
    name: "Edit groceries · Saved lists panel · none",
    route: "/groceries/[planId]/edit",
    source: "components/groceries/library/groceries-edit-library-panel.tsx:372",
    kind: "first-use",
    size: "section",
    context: { type: "section", heading: "Saved lists" },
    current: () => (
      <div className="rounded-lg border border-dashed border-border bg-card p-4 text-center">
        <p className="type-title">No lists yet</p>
        <p className="mt-1 type-caption text-muted-foreground">Create a list to save ingredients you add often.</p>
        <Button type="button" variant="outline" size="sm" className="mt-3">Create your first list</Button>
      </div>
    ),
    issues: [
      "🔵 nit: a fifth dashed treatment (rounded-lg, p-4, mt-1/mt-3 instead of gap tokens), with no role=status.",
      "🔵 nit: \"Create your first list\" vs \"New list\" on Saved lists for the same action.",
    ],
    proposal: {
      icon: <List />,
      title: "No saved lists yet",
      description: "Create a list to keep items you buy often.",
      action: { label: "New list", variant: "outline" },
    },
  },

  // ─── Inline: inside a dialog, panel or form ─────────────────────────────────────────
  {
    id: "batch-storage",
    name: "Batch dialog · Storage · none",
    route: "/plan/[planId] → batch badge",
    source: "components/planner/plan-batch-dialog.tsx:85",
    kind: "first-use",
    size: "inline",
    context: { type: "dialog", title: "Chickpea curry batch", heading: "Storage" },
    current: () => <p className="type-body text-muted-foreground">No meals in storage.</p>,
    issues: ["✅ Plain text is right at this size. The add action already sits beside the heading."],
    proposal: {
      icon: <Refrigerator />,
      title: "No meals in storage",
      description: "Add storage meals to keep part of this batch for later.",
    },
  },
  {
    id: "grocery-meal-selection",
    name: "Generate grocery list · no meals with ingredients",
    route: "/plan/[planId] → Generate grocery list",
    source: "components/planner/grocery-meal-selection-dialog.tsx:91",
    kind: "blocked",
    size: "inline",
    context: { type: "dialog", title: "Generate grocery list" },
    current: () => <p className="py-4 type-body text-muted-foreground">No ingredients to buy. Add meals with ingredients to this plan.</p>,
    issues: ["🔵 nit: title and description run together in one sentence. Copy is otherwise right."],
    proposal: {
      icon: <ShoppingBasket />,
      title: "No ingredients to buy",
      description: "Add meals with ingredients to this plan first.",
    },
  },
  {
    id: "library-empty-list",
    name: "Edit groceries · selected list · no items",
    route: "/groceries/[planId]/edit",
    source: "components/groceries/library/groceries-edit-library-panel.tsx:504",
    kind: "first-use",
    size: "inline",
    context: { type: "section", heading: "Weekly basics" },
    current: () => <p className="type-caption text-muted-foreground">Add items from the search above to populate this list.</p>,
    issues: ["🔵 nit: caption-only with no title. Saved list detail shows the same state in type-body."],
    proposal: {
      icon: <Carrot />,
      title: "No items in this list",
      description: "Add items from the search above.",
    },
  },
  {
    id: "log-presets",
    name: "Usuals dialog · none",
    route: "/log → Usuals",
    source: "components/log/log-presets-dialog.tsx:202",
    kind: "first-use",
    size: "inline",
    context: { type: "dialog", title: "Usuals" },
    current: () => <p className="type-body text-muted-foreground">You haven&apos;t added a usual yet. Add drinks, snacks or supplements you have most days.</p>,
    issues: ["🟡 risk: the <p> is rendered as a direct child of <ul>, which is invalid list markup. Screen readers announce an empty list."],
    proposal: {
      icon: <Coffee />,
      title: "No usuals yet",
      description: "Add drinks, snacks or supplements you have most days.",
    },
  },
  {
    id: "add-to-log",
    name: "Add to log · no prefilled ingredients",
    route: "/recipes/[slug] → Add to log",
    source: "components/recipes/recipe-page/add-to-log/add-to-log-form.tsx:291",
    kind: "first-use",
    size: "inline",
    context: { type: "dialog", title: "Add to log", heading: "Ingredients" },
    current: () => <p className="type-body text-muted-foreground">No ingredients were prefilled for this recipe. You can add rows manually or save without ingredients.</p>,
    issues: ["🔵 nit: two sentences where the pattern allows one. Copy is otherwise right."],
    proposal: {
      icon: <Carrot />,
      title: "No ingredients prefilled",
      description: "Add rows yourself, or save without ingredients.",
    },
  },
  {
    id: "log-meal-ingredients",
    name: "Log meal editor · no ingredients",
    route: "/log → meal",
    source: "components/log/log-meals-panel.tsx:581",
    kind: "first-use",
    size: "inline",
    context: { type: "section", heading: "Ingredients" },
    current: () => <p className="mb-4 type-caption text-muted-foreground">No ingredients yet.</p>,
    issues: ["🔵 nit: caption with mb-4 margin. Its neighbours in this list use type-body and no margin."],
    proposal: {
      icon: <CookingPot />,
      title: "No ingredients yet",
      description: "Add what went into this meal to count its nutrition.",
    },
  },
];

/** Live today, but only reachable from tests or a URL nothing links to. Listed, not prototyped. */
export const DEAD = [
  { source: "components/log/log-current-empty.tsx:6", note: "LogCurrentEmpty: no callers. Copy says logs come from plans, which is no longer true." },
  { source: "components/planner/plan-current-empty.tsx:29", note: "\"Create a plan to start logging\" branch: only reachable via /plan/current?tab=log, which nothing links to." },
  { source: "components/storage/storage-list.tsx:66", note: "StorageList: only imported by its test since the rolling-meals ledger replaced it." },
  { source: "components/storage/rolling-meals-section.tsx:67", note: "RollingMealsSection: only imported by its test." },
  { source: "components/catalog/shopping-items-list.tsx:46", note: "ShoppingItemsList: no callers since the unified Catalog list." },
];

/** Drop targets and empty slots: a separate, already-consistent pattern (size-7 bordered circle + Plus). */
export const PLACEHOLDERS = [
  { source: "components/planner/planner-slot-card.tsx:254", note: "Empty planner slot card (dashed, equal height)." },
  { source: "components/planner/planner-plan-column-empty.tsx:24", note: "Planner column idle / generation failed." },
  { source: "components/log/log-slots.tsx:38", note: "Empty log slot." },
  { source: "components/log/log-meals-panel.tsx:296", note: "\"Drag to add\" button. It also opens on click and tap, so the copy is wrong on touch." },
];

/** A missing value on a filled record, not an empty collection. Keep as muted body text. */
export const ABSENT_VALUES = [
  { source: "components/recipes/ingredient-note-panel.tsx:46", note: "No note added." },
  { source: "components/recipes/ingredient-member-adjustments-summary.tsx:150", note: "No adjustments per portion for this ingredient." },
  { source: "components/log/log-plan-summary.tsx:208", note: "No ingredient details recorded. (print)" },
  { source: "components/log/log-plan-summary.tsx:231", note: "No food entries recorded. (print)" },
];

/** SearchableSelect / Command empty labels, tallied from source. */
export const COMBOBOX_LABELS = [
  { label: "No ingredient found.", count: 7 },
  { label: "No category found", count: 3 },
  { label: "No category found.", count: 2 },
  { label: "No unit found", count: 2 },
  { label: "No protein found.", count: 2 },
  { label: "No item found.", count: 2 },
  { label: "No type found.", count: 1 },
  { label: "No recipe type found.", count: 1 },
  { label: "No recipe found.", count: 2 },
  { label: "No icon found.", count: 1 },
  { label: "No one by that name", count: 1 },
];

/** Distinct treatments in the live specimens above. */
export const TREATMENTS = [
  { name: "Dashed rounded-xl block with icon circle (documented)", count: 7, files: 3 },
  { name: "Same block without icon circle", count: 1, files: 1 },
  { name: "Solid shadow-xs card, left-aligned, inline icon, type-h2", count: 2, files: 1 },
  { name: "Solid p-6 card, left-aligned, no icon, type-title", count: 3, files: 3 },
  { name: "Solid p-6 card, type-h2", count: 1, files: 1 },
  { name: "Solid rounded-xl p-8, centered, type-h1 / type-h2", count: 2, files: 2 },
  { name: "Dashed rounded-lg p-4 with mt-* spacing", count: 1, files: 1 },
  { name: "Dashed rounded-md p-3 caption", count: 2, files: 1 },
  { name: "Plain muted text (body or caption)", count: 8, files: 8 },
];
