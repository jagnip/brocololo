# Unified Catalog: one list, one Create item form

Status: Draft for review. Round 2 of the grilling (shopping item delete and personal versions) was accepted on recommendation, not answered point by point; see Further Notes.

## Problem Statement

Catalog splits ingredients and shopping items into two tabs, and Create item first asks which of the two you want. The user has to know the system's internal distinction before they can find or add something, although the category (aisle) already implies it: Dairy is food, Cleaning is household. Each tab has its own list, filters and form, and the two forms disagree on field order, section headings, labels and grid widths. The ingredient form in particular looks chaotic: fields sit alone on rows of different widths, and the first block and Nutrition have no heading.

Shopping items also lag behind ingredients. They cannot be deleted. A public shopping item is fully read-only for non-admins, so a user cannot record their own supermarket link, notes or substitutions for it, while they can for a public ingredient.

## Solution

Catalog becomes one list grouped into category sections in aisle order, with ingredients and shopping items mixed by category. One Create item button opens one full-page form. The category decides which fields the form shows: food aisles show Nutrition and Units, household aisles show Amount. The type is asked only for Other, the one category that holds both. Values typed into hidden fields survive category switches, and everything that depends on the category sits in one block at the end of the form, so choosing a category never moves a field the user has already filled.

The merged form keeps every existing input on one shared four-column grid with a heading for every section. The same form is used for editing, where the item's type is locked, and inside the Recipe editor and Log dialogs, where the type is locked to Ingredient.

Shopping items reach parity with ingredients: owners and admins can delete them from the list, and personal versions of Supermarket URL, Notes and Substitutions work for public shopping items exactly as they do for public ingredients.

## User Stories

### List

1. As a user, I want one Catalog list containing both ingredients and shopping items, so that I don't have to know which type something is before looking for it.
2. As a user, I want the list grouped into category sections in aisle order, the same order as my grocery lists, so that the Catalog reads like the shop.
3. As a user, I want each section heading to show the category name and its total item count, so that I can see how big each aisle is.
4. As a user, I want section counts to stay correct while the list is still loading, so that the number doesn't change as I scroll.
5. As a user, I want the list to keep loading as I scroll, so that a large Catalog stays fast.
6. As a user, I want items sorted by category, then name, so that a section never appears twice while loading more.
7. As a user, I want ingredient rows to show kcal, fat, carbs and protein as outline badges, so that I can compare nutrition at a glance.
8. As a user, I want shopping item rows to show their default amount as an outline badge, so that I know the usual quantity.
9. As a user, I want nutrition and amount numbers to stay aligned across rows, so that the list is easy to scan.
10. As a user, I want to filter by category, so that I can focus on one aisle.
11. As a user, I want one search across both types with the placeholder "Search items", so that one query finds everything.
12. As a user, I want a "Nothing matches" empty state with a Clear filters button, so that I can recover from a filter that is too narrow.
13. As a screen reader user, I want the Category filter to have an accessible name, so that I know what the control does.
14. As a tablet user, I want Edit and Delete to be visible without hovering, so that I can reach them on touch screens.
15. As a desktop user, I want Edit and Delete to appear on row hover and keyboard focus, so that the list stays calm.
16. As a user, I want one Create item button in the header instead of a two-choice menu, so that I don't make a decision up front.

### Create item form

17. As a user, I want Create item to open a full page with Cancel and Create in the header, so that the form has room on every screen size.
18. As a user, I want the Create button label to follow the type (Create item, Create ingredient, Create shopping item), so that I know what will be saved.
19. As a user, I want the form to choose its fields from the category I pick, so that I only see what's relevant.
20. As a user, I want a hint saying "Choose a category to add nutrition, units or a default amount." before I pick a category, so that I know more fields are coming.
21. As a user, I want a Type choice (Ingredient / Shopping item) only when I pick Other, so that I'm only asked when the category can't decide.
22. As a user, I want everything that depends on the category to appear at the end of the form, so that choosing or switching a category never moves a field I've already filled.
23. As a user, I want typed values to survive switching between a food and a household category and back, so that I don't lose work.
24. As a user, I want a note saying hidden values won't be saved with this type, so that I'm not surprised when they're dropped.
25. As a user, I want Details first: Name (2 wide), Category, Icon, then Description, Brand and Who can see this… (2 wide), so that identifying fields come first.
26. As a user, I want Groceries next, the same for both types: Supermarket URL (2 wide), Notes, Substitutions, so that grocery details always sit in one place.
27. As a user creating an ingredient, I want Nutrition per 100g (Calories, Fats, Carbs, Proteins) and then Units (Default unit, conversion rows, Add conversion) at the end, so that the type-specific fields sit together.
28. As a user creating a shopping item, I want Amount (Default amount, Default unit) at the end, so that the type-specific fields sit together.
29. As a user, I want the ingredient's Default unit to start at g, as today, so that most ingredients need no change.
30. As a user, I want added conversion rows to grow downward after Default unit, so that adding one never moves fields above it.
31. As a user, I want every section to have a heading and every row to share the same four columns, so that field edges line up down the page.
32. As an admin, I want a Who can see this… choice of Public or Only me when creating, so that the options read plainly.
33. As an admin, I want visibility to be fixed after creation, as today, so that public items don't silently become private.
34. As a non-admin, I want my items to be Only me without being asked, so that I'm not shown a choice I can't make.
35. As an admin, I want to create and rename units from the unit search, as today, so that the merged form loses nothing.
36. As a user, I want the header button to say "Saving…" while the form saves, so that I know the click registered.
37. As a mobile user, I want the grid to collapse to fewer columns, so that fields stay readable.

### Editing

38. As a user, I want the edit page to use the same sections and order as create, so that creating and editing match.
39. As a user, I want editing to keep the item's type and only offer categories of that type, so that an ingredient never silently becomes a shopping item.
40. As a non-admin editing a public ingredient or shopping item, I want Details, Nutrition, Units and Amount disabled and Groceries editable, so that I can keep my own grocery notes without changing the shared item.
41. As any user, including an admin, I want my Supermarket URL, Notes and Substitutions for a public item to save as my personal version, so that my shop and notes don't overwrite anyone else's.
42. As a user, I want my personal version of a public shopping item to be used when I edit it, add it to a grocery list or see it in Saved lists, so that the notes I save actually show up.

### Dialogs

43. As a user creating or editing an ingredient from the Recipe editor, I want the same form with the type locked to Ingredient and only ingredient categories, so that fields and labels match Catalog.
44. As a user saving a Log ingredient to the Catalog, I want the same locked form, so that the item is complete and consistent.
45. As a dialog user, I want the grid to fall back to two columns at dialog width, so that fields aren't cramped.

### Delete

46. As an owner, I want to delete my own shopping item from its list row, so that I can remove mistakes and duplicates.
47. As an admin, I want to delete public shopping items, so that I can keep the shared catalog clean.
48. As a non-admin, I want no Delete button on public items, so that I can't attempt something I'm not allowed to do.
49. As a user, I want the shopping item delete confirmation to say it will be removed from my Saved lists, existing grocery lists keep it, and it can't be undone, so that I understand the effects before confirming.
50. As a user, I want ingredient delete to keep working as today from the list row, so that nothing regresses.

### Continuity

51. As a user with old bookmarks, I want the old ingredient and shopping item create addresses to open the new Create item page, so that my links still work.
52. As a user with an old shopping items link, I want it to open the unified Catalog, so that the link still lands somewhere useful.
53. As a user, I want existing edit addresses to keep working, so that links from other pages don't break.
54. As an admin, I want grocery values already stored on public shopping items carried into my personal version, so that the switch to personal versions doesn't lose them.
55. As a user, I want log-only and uncategorized ingredients to stay out of Catalog, as today, so that the list only shows catalog items.

## Implementation Decisions

### Catalog list

- One Catalog list data function returns a discriminated union of ingredient and shopping item rows, so the list and its API endpoint never handle two separate result sets.
- Sort order is category sort order, then name, then a stable tiebreak (type, then id). Pagination uses a compound cursor over those keys and pages across both tables, so sections never repeat or interleave.
- Section counts come from a separate per-category count query over both types, using the same search and category filter as the list. They don't depend on how many rows have loaded.
- Filters are category and search, shared across both types. The category filter offers every category that applies to either type. There is no type filter.
- Search matches name and the same fields each type searches today.
- Visibility rules are unchanged per type: public items plus the user's own, with log-only ingredients and ingredients without a category excluded.
- Public ingredient and public shopping item rows show the user's personal Groceries values where the row displays them.
- Rows inside a section don't repeat the category badge, because the section heading already names it.
- The header has one stable Create item action, replacing the Create item menu and the Ingredients / Shopping items tabs.

### Merged item form

- One item form module serves create, edit and the dialogs. It takes the item (optional), the locked type (optional), the categories, units, icon options and the user's admin flag.
- The type is derived from the category's applicability: ingredient-only categories mean Ingredient, shopping-item-only categories mean Shopping item, and categories that apply to both (Other) need an explicit Type choice. When the type is locked (edit, dialogs), only categories of that type are offered and no Type choice appears.
- The form holds one draft containing both types' fields. On submit, only the fields of the resolved type are validated and sent, through the existing ingredient and shopping item create and update actions. No new combined write endpoint.
- Section order and grid, as decided in the prototype:

  | Section | Row 1 | Row 2 |
  |---|---|---|
  | Details | Name (2) · Category · Icon | Description · Brand · Who can see this… (2, admins only, create only) |
  | Groceries | Supermarket URL (2) · Notes · Substitutions | |
  | Nutrition per 100g (ingredient) | Calories · Fats · Carbs · Proteins | |
  | Units (ingredient) | Default unit | conversion rows, then Add conversion |
  | Amount (shopping item) | Default amount · Default unit | |

  The type-specific end block also holds the Other Type choice, the choose-a-category hint and the hidden-values note. The grid is four columns on wide pages, two in dialogs and one on small screens.
- Labels: the visibility field reads "Who can see this ingredient / shopping item / item" depending on the resolved type, with the options Public and Only me. Labels use `FormLabel`, and optional fields use the `optional` prop.
- The submit label is "Create ingredient", "Create shopping item" or "Create item" (no type yet), or "Update …" when editing, and "Saving…" while submitting.
- Admin unit creation and renaming carry over from the current ingredient form, next to each conversion row.
- Public items edited by a non-admin: the Details and type-specific sections are disabled and Groceries stays editable.

### Routes

- New create address: `/catalog/create`.
- The old ingredient create and shopping item create addresses redirect to it with nothing preselected. `?view=shopping-items` redirects to `/catalog`.
- Edit addresses stay as they are: ingredients by slug, shopping items by id. Both render the merged form with the type locked.
- Route constants for the removed tab view are deleted once nothing references them.

### Shopping item delete

- New delete action for shopping items. The owner can delete their own items and an admin can delete public items; anyone else is refused at the action, not only in the UI.
- Delete is a list-row action next to Edit, as for ingredients, and isn't offered on the edit page.
- Effects follow the existing schema: removed from Saved lists, existing grocery list rows keep their text but lose the Catalog link, and personal versions are deleted with the item.
- Confirmation copy: "Delete {name}? It will be removed from your Saved lists. Existing grocery lists keep it. This can't be undone."
- Ingredient delete is unchanged.

### Personal versions of public shopping items

- Schema: a new shopping item user customization table, mirroring the ingredient one. Columns: user, shopping item, Supermarket URL, Notes (additional info), Substitutions (substitution note). Unique per user and shopping item, deleted together with either the user or the shopping item.
- The rule mirrors ingredients exactly. For a public shopping item, Supermarket URL, Notes and Substitutions always save to the editor's personal version, admins included; clearing all three deletes the personal version. The public row's values for those three fields are no longer read. Admins edit the other fields on the public row itself.
- Reading: one resolve function merges the personal version into a public shopping item wherever its Groceries values are read: the edit form, the Catalog list, adding the item to a grocery list, and Saved lists. Private shopping items keep their values on their own row.
- One-time data migration: for every public shopping item with any of the three values set, create a personal version for each admin with those values. Admins are configured per environment by Clerk ID, so the migration runs as a script with that environment's admin IDs, not as plain SQL. It must run before the code that stops reading the public values is deployed. After the migration, the public row's three values may be cleared; that is a separate, optional cleanup.

### Design system

- DESIGN.md: replace the Catalog component entry (Ingredients / Shopping items tabs, and Create item offering two choices) with the category-sectioned list and one category-led Create item form. Record the rejected Kind-led and In-context directions and the no-layout-shift end block. Run the design checks after the change.
- Compose existing primitives only: Card or row surfaces, Badge, Button, Form, SearchableSelect, Select and AlertDialog. No changes to the primitive folder.

## Testing Decisions

A good test exercises behavior through the highest public seam: what the user sees and submits, or what an action returns and stores. It never tests internal helpers or design-system class names. Visual state is asserted through roles, text, `aria-*` and `data-*` attributes such as `data-kind`.

Proposed seams, highest first:

1. **Merged item form (Vitest component test).** Category-driven sections, the Type choice for Other, values surviving category switches, the type-specific block always last, the locked type in edit and dialog modes, disabled fields for non-admins on public items, submit labels including "Saving…", and the payload sent for each resolved type. Prior art: the existing shopping item form test and the temporary prototype render test, whose cases move here.
2. **Server actions (Vitest).** Shopping item delete permissions and effects; Groceries fields on public shopping items saving to the personal version for admins and non-admins; clearing all three deleting the personal version; non-admins refused on public Details fields. Prior art: the existing shopping item and ingredient action tests.
3. **Catalog list data function (Vitest with a mocked database).** Ordering, the compound cursor across both types with no repeated sections, per-category counts matching the filters, visibility, exclusion of log-only and uncategorized ingredients, and personal versions merged into public rows. Prior art: the existing shopping items and ingredients database tests.

Also covered:

- Redirects for the old create and view addresses, asserted where route tests already exist.
- The migration script, tested on its pure mapping from public rows and admin IDs to personal versions.
- Grocery-list and Saved-list reads using personal versions, extending the existing shopping list action tests.
- The Catalog tabs test is replaced by tests for the sectioned list.

Mandatory verification: `npm run lint-dev && npm run typecheck`, `pnpm test`, then `npm run design:check -- --ci`.

## Out of Scope

- Converting an item between ingredient and shopping item.
- Changing which aisles apply to which type. Only Other holds both.
- A type filter in the list.
- Making the ingredient delete warning name its effects on recipes, logs and lists. Today it only says "This action cannot be undone"; that is a separate fix.
- Delete on the edit page.
- Changing visibility after creation.
- Clearing the public row's Groceries values after the migration (optional later cleanup).
- Changes to Groceries, Saved lists or grocery generation beyond reading personal versions.

## Further Notes

- Round 2 decisions accepted on recommendation, not explicitly confirmed: shopping item delete permissions and placement, delete effects and copy, mirroring the ingredient personal-version rule with the admin migration, non-admin editing of public shopping items, and where personal versions are read.
- Rejected directions: Kind-led (type chosen first in a dialog: adds the decision the change removes), In-context (an Add button per section opening a side panel: too many buttons, cramped on phones), and keeping tabs with a two-choice create menu (the current flow).
- The prototype under the proto Catalog route and its temporary test are deleted when the feature is built.
- Deploy order: migration script first, then the code that stops reading the public shopping item Groceries values.
