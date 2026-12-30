# Grocery navigation, fields and task panels

Status: Ready for implementation. Decisions come from the prototypes under `/proto` (groceries-nav, saved-lists-nav, list-filters, saved-list-add, fields, overlays), which are deleted when this ships.

## Problem Statement

Moving around Groceries is harder than it should be. The Groceries list mixes list actions and supermarket layout actions in one ⋯ menu. It cannot narrow a long list by category or name. Its rows look different from the Catalog rows they came from. Long recipe pills are clipped at both ends instead of ending in an ellipsis.

Saved lists show every list and its items on one long page. There's no index to scan, no page per list, and no quick way to browse the catalog and add items to a list. Spacing on the grocery pages doesn't match Catalog.

Across the app, input fields and selectors look different from one another. They differ in height, text size, surface colour, hover tint and focus treatment. The focus ring is the same colour as the field border, so keyboard users can barely see it. The calories field's "active target" border has the same problem. Slideouts are built differently from one another: the Log "Add to breakfast" panel has no drag handle and can't be swiped closed, and panel and dialog titles don't use a type preset.

There are also several data bugs:
- Supermarket layouts have no owner. Saving one under an existing name can overwrite another account's layout or Default.
- Creating a saved list has no name length limit.
- The Saved lists sidebar link doesn't highlight on a list's own page.
- Item counts include items that no longer exist.
- A list's "updated" date doesn't change when items are added or removed.
- Two saved lists can share a name.

## Solution

**Groceries list**
- A fixed controls row: Supermarket layout, Category, Search items and Show bought.
- The ⋯ menu holds list actions only.
- Rows use the Catalog row layout.
- Recipe pills truncate with an ellipsis.

**Saved lists**
- An index of lists, and a detail page for each list.
- On the detail page, an "Add items" task panel browses the catalog and toggles items in and out of the list. Changes save immediately.

**Spacing**
- Every grocery page uses Catalog's spacing.

**Design system**
- **Fields:** every field gets a role (Entry, Choice, Inline or Button), and each role has one shared set of rules. Focus is clearly visible.
- **Task panels:** one shared task panel component, `TaskPanel`. It opens as a bottom drawer on phones and a right sheet on desktop. Browse items and the Log meal panel both use it.
- **Dialog titles:** they move to the `type-h2` preset.
- **DESIGN.md:** records all of these rules.

**Data**
- Layouts become owned by a person, with Default as a shared, read-only built-in.
- Saved list names are unique per person and capped at 60 characters.
- Counts and the "updated" date reflect each list's real items.

## User Stories

### Groceries list

1. As a shopper, I want the supermarket layout picker as the first control on the Groceries list, so that I can set the aisle order before I start.
2. As a shopper, I want the layout dropdown to list my layouts and Default, so that I can switch between supermarkets.
3. As a shopper, I want "Edit aisle order" in the layout dropdown, so that I can fix the order without hunting in a menu.
4. As a shopper, I want "Edit aisle order" disabled when Default is selected, so that I can't try to change the shared layout.
5. As a shopper, I want "New layout" in the layout dropdown, so that I can set up a new supermarket in place.
6. As a shopper, I want to rename a layout from its aisle-order editor, so that its name keeps matching the shop.
7. As a shopper, I want to delete a layout from its aisle-order editor, so that layouts I no longer use don't clutter the dropdown.
8. As a shopper, I want lists using a deleted layout to fall back to Default, so that no list is left without an aisle order.
9. As a shopper, I want the layout picker to look like a field, not an outline button, so that it reads as a setting rather than an action.
10. As a shopper, I want a Category select that offers only the categories in this list, in aisle order, so that I can jump to one aisle.
11. As a shopper, I want to clear the Category select, so that I can return to the whole list.
12. As a shopper, I want to search items by name, ignoring case and accents, so that I can find "jalapeño" by typing "jalapeno".
13. As a shopper, I want search to match item names only, not recipe names, so that results stay predictable.
14. As a shopper, I want search to include bought items, so that I can check whether I already picked something up.
15. As a shopper, I want a "Show bought (N)" switch with the count, so that I know how many bought items are hidden.
16. As a shopper, I want Show bought off when I arrive, so that the list starts with what's left to buy.
17. As a shopper, I want filters to reset when I leave the page, so that I never come back to a mysteriously short list.
18. As a shopper, I want "No items match these filters" with a hint to change or clear them, so that an empty result doesn't look like an empty list.
19. As a shopper, I want the ⋯ menu to hold only share, save as list and delete, so that list actions aren't mixed with layout actions.
20. As a desktop shopper, I want the four controls in one row, so that the list starts high on the page.
21. As a phone shopper, I want the layout picker on its own row, Category and Search sharing the next row, and Show bought on a full-width row, so that every control is usable with a thumb.
22. As a phone shopper, I want to keep the Past lists and Saved lists cards, so that I can still reach them from Groceries.
23. As a shopper, I want grocery rows with a 28px icon and 8px gaps, like Catalog, so that items look the same everywhere.
24. As a shopper, I want long recipe pills to end in an ellipsis and show the full name on hover, so that I can read which recipe needs the item.
25. As a shopper, I want each category heading to show its item count, for example "Bakery 4", so that I can see how much is left in each aisle.

### Saved lists

26. As a planner, I want a Saved lists index, so that I can scan my lists without scrolling through their items.
27. As a planner, I want each index row to show the name, when it was last updated, the item count and a chevron, so that I can pick the right list.
28. As a planner, I want to search list names, so that I can find a list when I have many.
29. As a planner, I want "New list" in the top bar, so that creating a list is always in the same place.
30. As a planner, I want an empty state when I have no lists, so that I know how to start.
31. As a planner, I want a separate empty state when no list matches my search, so that I don't think my lists are gone.
32. As a planner, I want each list on its own page, so that I can focus on one list.
33. As a planner, I want breadcrumbs reading Groceries › Saved lists › list name, plus a back link, so that I know where I am and can return.
34. As a planner, I want the Saved lists sidebar link highlighted on a list's page, so that the sidebar agrees with the breadcrumbs.
35. As a planner, I want Rename and Delete in the list page's ⋯ menu, so that list management stays out of the way.
36. As a planner, I want the save status in the header, so that I know my changes are kept without a Save button.
37. As a planner, I want Category and Search items filters on the list page, matching Catalog, so that I can work with long lists.
38. As a planner, I want an "Add items" button in the top bar, so that I can grow the list from its own page.
39. As a planner, I want Add items to open a panel with its own Category and search, so that I can browse the catalog without losing my place in the list.
40. As a planner, I want catalog items grouped by category with icons, so that browsing feels like Catalog.
41. As a planner, I want each catalog row to toggle between + and ✓, so that I can add and remove items in one tap.
42. As a planner, I want each toggle saved immediately, so that closing the panel never loses work.
43. As a planner, I want the panel footer to show "N in this list" and a Done button, so that I can see what I've built and close deliberately.
44. As a planner, I want saved list rows to look like Catalog rows, so that the app feels consistent.
45. As a planner, I want item counts to skip items that no longer exist, so that the count matches what I see.
46. As a planner, I want a list's "updated" date to change when I add or remove items, so that the index shows real activity.
47. As a planner, I want an inline error, "You already have a list called …", when I reuse a name, so that my lists stay distinguishable.
48. As a planner, I want the duplicate check to ignore capital letters and extra spaces, so that "Weekly" and " weekly " count as the same name.
49. As a planner, I want list names capped at 60 characters when creating and renaming, so that names fit everywhere.
50. As a planner, I want my old `/saved-lists` links to keep working, so that bookmarks don't break.

### Layout ownership

51. As a household member, I want my layouts to be mine, so that saving one can't overwrite someone else's.
52. As a household member, I want Default to stay a shared, read-only layout, so that there's always a safe fallback.
53. As a household member, I want layout names unique within my own layouts, ignoring case and spaces, with an inline error, so that I can tell them apart.
54. As a household member, I want "Default" reserved as a name, so that no custom layout can be mistaken for it.
55. As an existing user, I want to keep every custom layout I use after the migration, so that my aisle orders survive.

### Fields

56. As a mouse user, I want every field and selector at 14px text, so that forms look consistent.
57. As a touch user, I want every field at 16px text and 44px tall, so that iOS doesn't zoom and fields are easy to hit.
58. As a user, I want Entry and Choice fields 36px tall and Inline fields 32px with a mouse, so that rows of fields line up.
59. As a user, I want typed values regular weight in the foreground colour, and placeholders regular weight and muted, so that I can tell values from hints.
60. As a keyboard user, I want a clearly visible focus ring on the field's outer box, so that I always know where I am.
61. As a user, I want no hover tint on fields, so that hovering doesn't look like a state change.
62. As a user, I want every field on the white card surface with the input border, including in dark mode, so that fields look the same on every page.
63. As a user, I want TextField and the search group at the same 36px height as other fields, so that they line up with selectors.
64. As a user, I want the calories field's "active target" state visible, so that I know which target is active.

### Task panels and dialogs

65. As a phone user, I want task panels to open from the bottom with a drag handle and swipe to close, so that they behave like native sheets.
66. As a phone user, I want the Log "Add to breakfast" panel to behave like Browse items, so that all task panels work the same.
67. As a phone user, I want the Log panel to stay above the keyboard while I search, so that I can see results as I type.
68. As a desktop user, I want task panels to open from the right at 448px wide, so that the page stays visible beside them.
69. As a user, I want a ✕ button on the panel's title row, so that I can close it without hunting.
70. As a user, I want a line under the panel header, so that scrolling content is visually separated from the title.
71. As a user, I want a footer only when there's a real action, so that panels don't end in empty bars.
72. As a user, I want dialog and panel titles in a consistent type preset, so that overlays feel like one family.
73. As a user, I want the ⋯ page actions menu unchanged, so that a quick menu still looks like a menu, not a task.

## Implementation Decisions

### Delivery

Ship in five independently reviewable releases, in this order:

1. **Data:** the six bug fixes and per-person layout ownership, including the migration.
2. **Design system:**
   - Field roles, the visible focus ring and the calories active border.
   - Dialog titles.
   - `TaskPanel`.
   - DESIGN.md and the component contracts.
3. **Groceries list:** the controls row, Catalog rows and the recipe pill truncation fix.
4. **Saved lists:** the index, the detail page and the Browse items task panel.
5. **Log:** move the "Add to breakfast" and edit-meal panel to `TaskPanel`, with a real-phone keyboard check.

Releases 3 and 4 depend on release 2, and the layout picker in release 3 depends on release 1.

### Layout ownership (schema)

- `ShoppingLayoutPreset` gains a nullable owner (a person). A null owner is only valid for the built-in Default.
- This is per person for now. When households exist, ownership moves to the household; the schema should not block that move.
- Names are unique per owner, compared after trimming, collapsing whitespace and lower-casing. Store or index a normalised name to enforce this in the database, not only in the action.
- "Default" is reserved, compared the same way.
- Every layout read and write is scoped to the owner, plus the built-in Default for reads. "Save layout" can no longer find a layout by name across all users. This lookup is the cause of the overwrite bug.
- Default stays read-only: it can't be renamed, deleted or have its aisle order edited. The existing built-in guard stays.
- Deleting a layout moves every grocery list using it back to Default, as it does today. It also clears the owner's default layout when that layout was deleted.

**Migration:**
1. For each custom layout, find every person who uses it, either as their default layout or on one of their grocery lists.
2. Give each of those people their own copy, with the same name and aisle order.
3. Repoint their default and their lists to the copy.
4. Delete custom layouts that nobody uses.
5. If one person would end up with two layouts whose names clash once normalised, add a numeric suffix to the later one.
6. Run the migration against a backup first, then on prod (the prod host differs from the worktree `.env`).

### Saved lists (data)

- **Creation:** creating a list uses the same 60-character limit and validation as renaming.
- **Unique names:** list names are unique per user under the same normalisation as layouts, enforced in the database. Creating and renaming both return a typed duplicate error. The form shows it inline under the name field as "You already have a list called <name>".
- **Item counts:** counts only include items whose ingredient or shopping item still exists. Today an item can keep pointing at a deleted ingredient, and those items are skipped.
- **Updated date:** adding, removing or reordering items updates the list's "updated" date. Use one write path, so that every item mutation touches the parent list.

### Routing and navigation

- `/saved-lists` stays as the index. Each list's page is `/saved-lists/[id]`, owner-scoped, and returns not-found for other users' lists.
- The sidebar treats `/saved-lists/*` as the Saved lists destination. Use the same prefix matching as the other nested destinations.
- On a list's page, breadcrumbs read Groceries › Saved lists › list name, with a hierarchical back link on mobile.
- On the index, "New list" is the top bar action. On a list's page, "Add items" is the top bar action, with Rename and Delete in ⋯.
- Saved list pages opt into the header autosave status.

### Groceries list controls

- The controls row, in order:
  1. Supermarket layout dropdown. It lists the layouts (pick one), then "Edit aisle order" (disabled on Default), then "New layout".
  2. Category select.
  3. Search items.
  4. Show bought (N) switch.
- Picking a layout keeps today's behaviour: it sets this list's layout. Saving a new layout also makes it the person's default for new lists.
- Rename and Delete layout move from the ⋯ menu into the aisle-order editor:
  - A name field.
  - A destructive "Delete layout" button, with confirmation.
- Category options come from the categories present in this list, in the active layout's aisle order. The select can be cleared.
- Search matches item display names only. It ignores case and diacritics, and it reveals bought items while a query is active.
- Filter state (Category, Search, Show bought) is session-only component state. It isn't in the URL and isn't persisted. Show bought starts off.
- The ⋯ menu holds share, save as list and delete.
- Empty result: "No items match these filters" plus a hint to change or clear them.
- Responsive layout:
  - Desktop: one row.
  - Mobile: the layout picker on its own row, Category and Search sharing the next row, and Show bought on a full-width row.
- The Past lists and Saved lists cards stay on mobile.
- Search and category matching are pure functions shared by the Groceries list, the saved list page and the Browse panel. Name matching folds case and accents the same way everywhere.

### Rows and spacing

- Grocery rows use the Catalog row layout: checkbox, 28px icon, 8px gaps, `rounded-md`, `p-nest`. The second line keeps the amount and recipe pills.
- Each recipe pill wraps its text in its own truncating element inside the Badge, and the full recipe name goes in its title. The Badge centres its content, so truncating the Badge itself clips both ends.
- Spacing on every grocery page, taken from Catalog:
  - The filter bar sits straight under the header (`pt-1`), with 16px below it (`pb-4`).
  - 24px between category sections.
  - 8px from a heading to its rows and between rows (`gap-item`).
  - Each category heading shows its item count.
- Saved list rows and Browse rows use the same Catalog row layout.

### Browse items task panel

- It opens from "Add items" in a `TaskPanel` titled for the task, with a caption on desktop.
- The body is its own Category select and search, then catalog ingredients and shopping items grouped by category, with icons.
- Each row toggles + / ✓ and saves immediately through the existing add and remove list-item actions. The update is optimistic, with a revert and an error toast on failure.
- The footer shows "N in this list" and Done.

### Fields

- Every field primitive belongs to one role:

  | Role | Primitives | Height (mouse / touch) |
  |---|---|---|
  | Entry | Input, Textarea, TextField, search group, stepper | 36px / 44px |
  | Choice | Select, SearchableSelect, supermarket trigger, date pickers, multi-selects | 36px / 44px |
  | Inline | small Input, small Select, calories | 32px / 44px |
  | Button | audience count | keeps Button styling |

- Shared rules for every role except Button:
  - **Text:** 14px with a fine pointer, 16px with a coarse pointer, chosen with a pointer media query rather than breakpoints.
  - **Values:** regular weight, foreground colour.
  - **Placeholders:** regular weight, muted.
  - **Surface:** `bg-card` with `border-input`, in light and dark mode.
  - **Hover:** no hover tint.
  - **Focus:** one ring on the outer box. When focus is inside, the border uses the `primary` token, with a 3px `primary` ring at 25% opacity. The inner input, textarea and trigger draw no outline of their own.
- The calories field's "active target" border uses the `primary` token.
- The rules live in the field primitives themselves. The DESIGN.md exception for `components/ui/` widens from form typography to these field primitives (Input, Textarea, Select, the search group, SearchableSelect, and the date and multi-select triggers). The exception is limited to these field rules.
- TextField and the search group drop from 40px to 36px.
- The supermarket trigger becomes a Choice field, not an outline Button.

### Dialog titles

- `DialogTitle` and `AlertDialogTitle` use the `type-h2` preset. This is done by widening the same `components/ui/` exception to the title slot of Dialog and AlertDialog only, so all 23 dialogs change together.

### TaskPanel

`TaskPanel` is a new wrapper in `components/` that composes Sheet and Drawer without editing `components/ui/`. This interface comes from the overlays prototype:

```ts
type TaskPanelProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Visible under the title on desktop; screen-reader only on phones. */
  description: string;
  /** Only for a real action beyond closing (e.g. count + Done). Sits above a top border. */
  footer?: ReactNode;
  /** Starts flush under the header separator and pads itself with p-sheet. */
  children: ReactNode;
};
```

| | Phone | Desktop |
|---|---|---|
| Opens from | Bottom Drawer, 5/6 of the screen height, drag handle, swipe to close | Right Sheet, 448px |
| Title | `type-title`, foreground | `type-h2`, foreground, `type-caption` description below |
| ✕ | Ghost icon button on the title row | Same; the Sheet's built-in ✕ is off |
| Header | `pt-1 pb-3`, `px-sheet`, line under it | `p-sheet`, line under it |
| Footer | Only with a real action, line above, `p-sheet` | Same |

- Content brings its own `p-sheet` padding under the separator.
- The ⋯ page actions menu and the mobile sidebar don't change.
- The Log meal panel moves to `TaskPanel` in release 5. Its keyboard-inset handling must keep working inside the Drawer: the search field and results stay above the on-screen keyboard.

### DESIGN.md and contracts

- Add to DESIGN.md:
  - The field roles and shared field rules.
  - The visible focus ring.
  - The widened `components/ui/` exception.
  - Grocery spacing.
  - The Task panel / Menu split.
  - Dialog titles on `type-h2`.
  - The layout ownership rule.
  - The saved list index → detail pattern.
- Add `TaskPanel` to the component index.
- Update the Sheet, Drawer, Dialog and field contracts in `design-system/`.
- Regenerate the theme only if tokens change. None are expected.

## Testing Decisions

- A good test exercises behaviour through the public seam: given these inputs, the user sees, or the database holds, this result. It doesn't assert on Tailwind or design-system class names. Visual states are exposed as `data-*` attributes (for example the field role, or the calories active target) and asserted there.
- **Seams:**
  1. **Data layer:** the layout and saved list functions in the database module. Postgres-backed tests cover:
     - Owner scoping: one user's save can't touch another user's layout or Default.
     - Normalised name uniqueness for layouts and saved lists, plus the reserved "Default".
     - Counts skipping items that no longer exist.
     - The "updated" date changing on item add and remove.
     - The 60-character create limit.
     - The migration: copies per user, repointed lists and defaults, unused layouts deleted, name clashes suffixed.
  2. **Filtering:** the shared matching functions (case and accent folding, names only, category options in aisle order, search revealing bought items), as plain Vitest unit tests.
  3. **Components:** Vitest and Testing Library tests for:
     - The Groceries controls row and empty state.
     - The Saved lists index and its empty states.
     - The saved list detail page header actions.
     - The Browse panel toggle and footer count.
     - `TaskPanel` in both forms.
     - Sidebar highlighting on `/saved-lists/[id]`.
- **Prior art:**
  - Data-layer tests: the existing `*.postgres.test.ts` files (rolling meals, planner) and the mocked Prisma tests (shopping list, shopping list share).
  - Component tests: the saved-lists topbar, sidebar and app tab bar tests, and the groceries share dialog test.
- There's no `__test-view__` Playwright setup in the repo yet. Page-level coverage uses component tests at the page controller seam. Setting up Playwright test-view is not part of this spec.
- **Manual:** test release 5 on a real phone (iOS Safari): the Log panel opens as a Drawer, swipes closed, and keeps its search above the keyboard.
- Every release ends with `npm run lint-dev && npm run typecheck`. UI releases also run `npm run design:check -- --ci`.

## Out of Scope

- Catalog changes beyond inheriting the shared field rules.
- The groceries edit page's saved-lists panel, which stays as it is.
- Adding a saved list's items to the current grocery list from its detail page. That still happens from the groceries edit page.
- Household-level layout ownership. This spec uses per-person ownership and keeps the move to households possible.
- The Sheet open animation (500ms ease-in-out). Changing it means editing a primitive outside the exception.
- Putting filter state in the URL or saving it.
- Playwright test-view infrastructure.
- Rejected prototype options:
  - Groceries: Current, View menu, Views.
  - Saved lists: Current, Breadcrumb switcher.
  - Filters: Filter chips, Jump chips.
  - Add items: Picker, Multi-pick, One search.

## Further Notes

- Delete `app/(main)/proto/` in the last release. Nothing in production may import from it; `TaskPanel` and the matching helpers are rebuilt in `components/` and `lib/`.
- The ownership bug and the duplicate-name bugs come from the same cause: names looked up without an owner. Fix that lookup first in release 1 so that the later releases build on scoped data.
- The recipe pill clipping is live in production today and ships in release 3, but it is small enough to ship early on its own if needed.
