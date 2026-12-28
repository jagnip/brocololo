# Spec: Custom meals and inline ingredients on the Log

Status: ready for implementation once the testing seams below are confirmed. Depends on the custom-meal placeholder icon branch landing on main first.

This spec comes from a shaping interview (four grilling rounds) and the polished bottom-sheet prototype (`?variant=A` on the Log page, in-memory only). The prototype is a primary source for every interaction described here. Capture it on a throwaway branch before deleting it from this one.

## Prototype reference

The prototype lives in this worktree, uncommitted. Run `npm run dev` and open `/log?variant=A`. It only renders outside production and saves nothing: all state is in memory, and the real form's submit is redirected away from the server actions.

Prototype files, in `components/log/prototype-custom-meals/`:

- `variant-a-sheet.tsx`: **interaction source of truth** for slot cards, meal rows, the bottom sheet, the pick list and the meal editor. Covers sheet actions on mobile versus the desktop editor column, and scrolling to a new row.
- `prototype-ingredient-dialog.tsx`: **interaction source of truth** for the Create/Edit ingredient dialog. Covers:
  - the fixed header, scrolling body and fixed footer
  - the Save to Catalog checkbox
  - the log-only form, built on the Catalog schema subset
  - the embedded Catalog form, submitted through `formId`
  - the Catalog edit with no checkbox
- `use-prototype-log-state.ts`: **behaviour reference** for meals and ingredients:
  - add, save, move, remove and duplicate a meal; duplicating copies log-only ingredients
  - create, update and promote a log-only ingredient, and save a Catalog ingredient
  - macro totals, and the "log only" descriptor
- `prototype-dnd.tsx`: drop zones, dropping a planned meal into a slot, and moving a meal between slots.
- `use-visual-viewport.ts`: keeps the sheet and dialog above the keyboard; touch-only autofocus guard.
- `log-custom-meals-prototype.tsx`: the `?variant=A` gate and the on-screen state dump.
- `prototype-shared.tsx`: helpers only.

Production files the prototype already changed. These are optional additions; keep the ones the implementation needs:

- `components/log/log-ingredient-rows.tsx`: `onCreateIngredient`, `onEditIngredient`, `canEditIngredient`, `searchExcludedIds`.
- `components/ingredients/form/ingredient-form.tsx`: `onSubmitValues`, `formId`, `hideActions`.
- `lib/validations/ingredient.ts`: `logOnlyIngredientSchema`.
- `lib/log/meal-selector-options.ts`: `imageUrl` and `slug` on repository recipe options.
- `components/log/log-day-view.tsx`: long-press sensors (prototype only, behind the variant check).
- `components/log/log-active-day-view.tsx`: renders the prototype for `?variant=A`.
- `components/recipes/recipe-image-placeholder.tsx`, `components/ingredients/form/form-dependencies.ts`, `public/icons/ingredients/custom-meal.svg`: the cloche placeholder everywhere. These overlap the custom-meal icon branch, which merges first.
- `next.config.ts`: `allowedDevOrigins` for phone testing on the LAN. Dev only.

Don't ship the prototype folder or the `?variant=A` gate. Fold the validated behaviour into the real Log components, then delete both.

## Problem Statement

I log what I actually eat on my phone, usually right after eating. Today a Log slot gives me a recipe selector, then a separate "Add ingredient" area. The two feel like different places. Anything that isn't a recipe collapses into one unnamed "Custom lunch" per slot, and I can't give it a name.

When I eat out, or eat something packaged, the food often isn't in my Catalog. Today I have two options, and both are bad:

- Leave the Log, create a full Catalog ingredient, then come back.
- Log a substitute I know is roughly equivalent.

Sometimes the item is worth keeping in the Catalog. Often it's a one-off, like a restaurant dish or a snack bar I'll never buy again, and I don't want it in my Catalog, search, recipes or Usuals.

## Solution

A slot holds several **meals**. Each meal is either:

- a **recipe**, or
- a **custom meal** built from ingredients, with an optional name that defaults to "Custom breakfast", "Custom lunch", "Custom snack" or "Custom dinner".

**Adding a meal.** Tapping a slot's Add button opens one list. "New custom meal" comes first, then the recipes. So starting a custom meal is as direct as picking a recipe.

**Editing a meal.** Tapping a meal opens its editor: name (custom meals only), live macros, and ingredient rows.

**Missing ingredients.** When an ingredient I search for doesn't exist, I create it from the row without leaving the Log. A dialog asks whether to **Save to Catalog**:

- **Unticked (the default):** the ingredient is **log-only**. It has just a name and calories, fat, carbs and protein per 100 g. It exists only in that meal and never appears in search.
- **Ticked:** the full Catalog ingredient form, including the icon, units and shopping details.

I can later edit a log-only ingredient, or promote it to the Catalog. I can also edit Catalog ingredients from the same row. That change applies everywhere the ingredient is used, including past logs.

**Phone (the main use case).** All of this happens in a bottom sheet that stays usable with the keyboard open. On desktop, the same editor sits in a column beside the slots.

**Moving meals.**
- Planned meals from the plan can be dragged into a slot.
- Meals can be dragged between slots.
- On touch, dragging needs a long press, so a normal tap still opens the meal.

## User Stories

### Slots and meals

1. As a person logging intake, I want a slot to hold several meals, so that a lunch of a sandwich plus a yoghurt is recorded as two things.
2. As a person logging intake, I want each slot shown as a card with its label, an Add button and the slot's total macros, so that I see each meal time at a glance.
3. As a person logging intake, I want each meal in a slot listed with its thumbnail and name, so that I can tell recipes and custom meals apart.
4. As a person logging intake, I want recipes without a photo and custom meals to show the meal (cloche) icon, so that every photo-less meal looks consistent.
5. As a person logging intake, I want an empty slot to say "Drag to add" and accept a tap to add, so that the empty state is also the entry point.
6. As a person logging intake, I want the slot's calorie, fat, carbs and protein badges to update as I edit, so that I see the effect immediately.
7. As a person logging intake, I want each meal row to show its calories on desktop, so that I can compare meals without opening them.
8. As a person logging intake, I want Duplicate and Remove on each meal row, so that I can copy a meal to another day or delete it without opening it.
9. As a person logging intake, I want Duplicate and Remove always visible on touch devices and revealed on hover or keyboard focus on desktop, so that they're reachable on every device without cluttering the desktop rows.
10. As a person logging intake, I want daily totals to include every meal in every slot, so that the Summary stays correct.

### Adding a meal

11. As a person logging intake, I want tapping Add on a slot to open one list with "New custom meal" first and recipes below, so that both kinds of meal are equally quick to add.
12. As a person logging intake, I want the search field focused as soon as the list opens, including on my phone, so that I can type immediately.
13. As a person logging intake, I want what I type to filter recipes and to become the custom meal's name (`New custom meal "Pho"`), so that one field serves both.
14. As a person logging intake, I want "New custom meal (Custom lunch)" when I haven't typed anything, so that I know what it will be called.
15. As a person logging intake, I want "No recipe found." when the search matches no recipe, so that the empty state matches the rest of the app.
16. As a person logging intake, I want picking a recipe to add it to the slot with its ingredients, so that logging a recipe is one tap.
17. As a person logging intake, I want picking New custom meal to open an empty meal editor, so that I can add ingredients straight away.

### Custom meals

18. As a person logging intake, I want to name a custom meal optionally, so that "Pho at Saigon" is recognisable later.
19. As a person logging intake, I want an unnamed custom meal called "Custom <meal type>", so that I'm never forced to invent a name.
20. As a person logging intake, I want the name field's placeholder to show the default name, so that I know what an empty name means.
21. As a person logging intake, I want to change a recipe meal's ingredients while it keeps the recipe name, so that "Pancakes with extra banana" still counts as Pancakes.
22. As a person logging intake, I want the meal editor's macros to update as I change amounts, so that I can adjust portions to a target.
23. As a person logging intake, I want Save disabled until something changed, so that I don't make empty saves.
24. As a person logging intake, I want row errors (no ingredient, no unit, amount not above 0) shown on Save, using the current Log messages, so that incomplete rows are never saved.
25. As a person logging intake, I want a "Ingredients updated" toast after saving, so that I know the save happened.
26. As a person logging intake, I want custom meals reusable only by duplicating them from the Log, so that one-off meals don't become a second recipe library.

### Ingredient rows

27. As a person logging intake, I want the ingredient selector to show category, descriptor and brand like every other ingredient selector, so that two "Salmon" entries are distinguishable.
28. As a person logging intake, I want "Add ingredient" to add a row and scroll it into view, so that I don't have to scroll to find it.
29. As a person logging intake, I want choosing an ingredient to fill its default unit and focus the amount, so that entering a row is quick.
30. As a person logging intake, I want an edit (pencil) action beside the selected ingredient on every row, so that I can fix any ingredient from where I use it.
31. As a person logging intake, I want log-only ingredients marked "log only" in the selector, so that I know they aren't in the Catalog.
32. As a person logging intake, I want log-only ingredients never offered in search, except in rows that already use them, so that one-offs don't pollute search.

### Creating a missing ingredient

33. As a person logging intake, I want "Create <typed name>" in the ingredient search when nothing matches, so that I can add a missing ingredient without leaving the meal.
34. As a person logging intake, I want the create dialog prefilled with the name I typed, so that I don't type it twice.
35. As a person logging intake, I want Save to Catalog unticked by default, so that the fast path is the one-off ingredient.
36. As a person logging intake, I want the log-only form to ask only for name and calories, fat, carbs and protein per 100 g, so that I can copy a label in seconds.
37. As a person logging intake, I want log-only ingredients measured in g or ml, so that label values per 100 g work directly.
38. As a person logging intake, I want ticking Save to Catalog to show the full Catalog ingredient form, including icon, category, units and shopping details, so that I never have to come back to the Catalog to finish it.
39. As a person logging intake, I want the checkbox caption to explain the consequence ("Only in this meal. It won't appear in search." versus "Available in search, recipes and Usuals."), so that the choice is clear.
40. As a person logging intake, I want validation in both forms to work like the Catalog form, with a message under each field, shown on submit and updated as I type, so that errors look the same everywhere.
41. As a person logging intake, I want the created ingredient placed into the row that asked for it, on its default unit, so that I can enter the amount next.
42. As a person logging intake, I want Enter on the phone keyboard to submit the dialog, so that I don't have to close the keyboard to reach the button.

### Editing and promoting ingredients

43. As a person logging intake, I want to edit a log-only ingredient's name and nutrition, so that I can fix a typo or a wrong label value.
44. As a person logging intake, I want to promote a log-only ingredient by ticking Save to Catalog while editing it, so that a one-off I keep buying becomes a proper ingredient.
45. As a person logging intake, I want promoting to keep every row that uses the ingredient, so that past meals stay intact.
46. As a person logging intake, I want to edit a Catalog ingredient from a row, using the full Catalog form without the Save to Catalog checkbox, so that I can fix nutrition where I notice it's wrong.
47. As a person logging intake, I want a Catalog edit to apply everywhere the ingredient is used, including past logs, so that my history reflects the corrected values.
48. As a person logging intake, I want every field of a Catalog ingredient prefilled when I edit it from the Log, so that editing from the Log never blanks fields I didn't touch.

### Dialog and sheet behaviour on the phone

49. As a person logging on my phone, I want the meal editor in a bottom sheet with a title and a ✕, so that I can close it in one tap.
50. As a person logging on my phone, I want the sheet to shrink above the keyboard, so that I can reach the rest of the sheet without dismissing the keyboard.
51. As a person logging on my phone, I want Add ingredient and Save pinned at the bottom of the sheet, stacked full width, so that they're always reachable.
52. As a person logging on my phone, I want the sheet to close after Save, so that I'm back on the day view.
53. As a person logging on my phone, I want the ingredient dialog to have a fixed header, a scrolling body and a fixed footer, so that the scrollbar stays within the fields and the buttons are always visible.
54. As a person logging on my phone, I want the dialog to fit above the keyboard with a small margin, so that it never touches the screen edges.
55. As a person logging on my phone, I want the dialog's title, ✕ and buttons to match the app's other dialogs: default title size, ✕ centred on the title row, [Cancel][Primary] right-aligned and stacked on mobile, so that it feels part of the app.
56. As a person logging on my phone, I want inputs that never zoom the page and a keyboard that never opens by itself (except in the Add search), so that the layout doesn't jump.

### Desktop

57. As a person logging on desktop, I want the meal editor beside the slots instead of a sheet, so that I can edit while seeing the day.
58. As a person logging on desktop, I want only Add ingredient and Save in the editor's action row, so that Duplicate and Remove stay on the meal rows.
59. As a person logging on desktop, I want the selected meal highlighted in its slot, so that I know which meal the editor shows.

### Drag and drop

60. As a person logging intake, I want to drag a planned meal from my plan onto a slot to add it as a meal, so that logging a planned meal stays quick.
61. As a person logging intake, I want to drag a meal from one slot to another, so that I can fix a meal logged under the wrong meal type.
62. As a person logging on touch, I want a drag to start only after a long press, so that a tap opens the meal and a scroll doesn't drag it.
63. As a person logging intake, I want the target slot highlighted while I drag over it, so that I know where the meal will land.
64. As a keyboard user, I want to open a meal with Enter and to drag with the keyboard sensor, so that both work without a pointer.

### Duplicating

65. As a person logging intake, I want to duplicate a meal to another date and meal type, so that leftovers or repeated meals take one action.
66. As a person logging intake, I want a duplicated meal's log-only ingredients copied as independent ingredients, so that editing one copy never changes the other.
67. As a person logging intake, I want confirmation when a meal is copied to another day, so that I know it worked even though I can't see that day.

### Usuals and scope

68. As a person managing Usuals, I want Usuals to hold only Catalog ingredients, so that a log-only ingredient never becomes a recurring chip.
69. As a household member, I want every meal recorded for one person, so that each person's intake stays separate.
70. As a person logging intake, I want my existing logs to show exactly as before after the change, so that no history is lost.

## Implementation Decisions

### Domain vocabulary

- **Meal**: one item in a slot. Stored as a Log entry recipe row (`LogEntryRecipe`). Each meal is a recipe meal or a custom meal.
- **Custom meal**: a meal that isn't linked to a repository recipe, built from ingredient rows, with an optional name.
- **Log-only ingredient**: an ingredient that exists only for the log entries that use it. It has a name and macros per 100 g, uses g and ml, is hidden from search, and can be promoted.
- **Catalog ingredient**: today's ingredient. It is unchanged, still per user.
- **Slot**: today's `LogEntry`, one per person, date and meal type. It holds an ordered list of meals.

### Schema changes

1. **Meal kind on `LogEntryRecipe`.** Add a `kind` column with the values `RECIPE` and `CUSTOM`. Today the kind is inferred from nulls, and three cases have to stay distinguishable:
   - **Recipe:** `RECIPE` with a source recipe.
   - **Recipe removed:** `RECIPE` whose source recipe was deleted. It keeps showing "Recipe removed".
   - **Custom:** `CUSTOM`, whether it was planned (named from its plan slot) or created in the Log.

   `customName` stays nullable. Display falls back to "Custom <meal type>".
2. **Every ingredient row belongs to a meal.** Today, ingredient rows with no meal (`entryRecipeId` null) render as one synthetic "Custom <meal>" card. Migration:
   - Wrap each entry's loose rows in one new `CUSTOM` meal at position 0 with a null name.
   - Then make `entryRecipeId` required, and cascade deletes from the meal to its rows.

   The view model's synthetic custom card goes away.
3. **Log-only ingredients live in the `Ingredient` table**, marked with a `logOnly` boolean (default false). That reuses ingredient rows, macro maths and unit conversions unchanged.
   - Log-only ingredients have `userId` set, no category, and exactly two unit conversions: g and ml, each 1 gram per unit, with g as the default.
   - `categoryId` becomes nullable at the database level. A Catalog ingredient still requires a category through the Catalog form's validation.
   - If no `ml` unit exists, seed one.
4. **Promotion edits the row in place.** Promoting flips `logOnly` to false and writes every Catalog form field to the same row, so every ingredient row that uses it keeps its link.
5. **No change** to `LogPreset` or `LogPresetIngredient`. Usuals creation and editing reject log-only ingredients in validation, which enforces Usuals holding only Catalog ingredients.

### Write operations (Log DB module and server actions)

All writes run in the existing Log write transaction and check ownership the same way the current Log writes do.

- **Save meal**: creates or updates one meal in a slot for a person, date and meal type. It creates the slot if missing.
  - Input: the meal's id (absent when new), kind, source recipe, plan slot, custom name and ingredient rows.
  - New meals are appended after the slot's existing meals.
  - It replaces the meal's ingredient rows.
  - Row validation reuses the current editor row schema and the supported-unit check.
- **Remove meal**: deletes one meal and its rows. An empty slot stays as it is today.
- **Move meal**: moves one meal to another meal type on the same date, appended at the end. It replaces the current whole-slot move for the prototype's drag.
- **Duplicate meal**: copies one meal to a target date and meal type, for the same person.
  - Log-only ingredients referenced by the meal are copied as new log-only ingredients, so the copies are independent.
  - Catalog ingredients are referenced, not copied.
- **Place planned meal**: the existing planner-pool placement, adapted to create one meal of the right kind in the target slot.
- **Create log-only ingredient**: takes a name and macros per 100 g, using the new log-only schema subset, which reuses the Catalog form's own rules and messages. Returns the ingredient id and default unit.
- **Update log-only ingredient**: same input, applied in place.
- **Promote log-only ingredient**: takes the full Catalog form values and applies them in place.
- **Edit Catalog ingredient from the Log**: reuses the existing ingredient update action. Opening it loads the full ingredient (icon, category, units, supermarket link, shopping details) first. The Log's ingredient options don't carry those fields, and saving without them would overwrite real values with blanks.
- **Orphan cleanup**: when a write removes the last ingredient row that references a log-only ingredient, delete that ingredient in the same transaction.

### Read model

- Log reads return each slot's meals in position order. Each meal carries:
  - kind, display title, recipe slug and photo
  - macros
  - ingredient rows, each with the ingredient's source (Catalog or log-only)
- The ingredient options sent to the Log include log-only ingredients only where the day's rows reference them. They carry a "log only" descriptor.
- Every Catalog-facing query excludes log-only ingredients: Catalog lists, ingredient search, recipe editor, planner custom ingredients, groceries, Usuals and the icon picker's ingredient data.

### UI composition

- **Slot card.** The existing Card styling:
  - `rounded-lg`, `px-card-x py-card-y`, no shadow; `bg-accent/50 border-primary` while it's a drop target or being added to.
  - Header row: `type-h3` label, plus an outlined small "Add" button with no icon.
  - Below the header: outline macro badges at the default Badge size.
  - Then the meal rows, or a dashed "Drag to add" button.
- **Meal row.** A draggable Card with:
  - a 32 px thumbnail: the recipe photo, otherwise the meal placeholder icon
  - a truncated title
  - kcal on fine pointers, replaced by Duplicate and Remove on hover or focus
  - Duplicate and Remove always shown on coarse pointers
  - The row's hover, focus and touch polish is deliberately left for one combined pass.
- **Bottom sheet (below `sm`).**
  - Opens from the bottom at 5/6 of the height and follows the visual viewport, so it sits above the keyboard.
  - Its own header: title plus a ghost ✕ centred on the title row.
  - Two panels: pick, then editor.
  - On iOS, opening Add focuses the search input by focusing a hidden input during the tap, then moving focus to the real input.
  - Other panels don't autofocus on touch.
- **Pick panel.** A command list:
  - The New custom meal item comes first.
  - Then a Recipes group.
  - "No recipe found." uses the command empty state's look.
- **Meal editor.** Sections, each with a bottom border:
  - name input (custom meals) or recipe name (recipe meals)
  - macro badges
  - ingredient rows

  Actions:
  - **Sheet:** pinned and stacked, [Add ingredient] then [Save].
  - **Desktop:** inline [Add ingredient][Save] only.

  Adding a row scrolls the editor's own scroller to the end after layout. Use `scrollTo` rather than `scrollIntoView`, because iOS ignores the latter inside the fixed sheet.
- **Ingredient rows.** The existing ingredient rows component gains three optional capabilities:
  - a "Create <name>" option that hands back the row and the typed name
  - a per-row edit action beside the ingredient selector
  - a set of ingredient ids hidden from search unless that row already uses them

  Existing callers are unaffected.
- **Ingredient dialog.**
  - Fixed header, scrolling body, fixed footer.
  - Width matches the recipe editor's create-ingredient dialog. Height is `90dvh`, capped to the visual viewport minus 16 px.
  - Title at the default size. The ✕ is a ghost icon button in the title row, with a 44 px hit area.
  - Footer: [Cancel][Create ingredient | Update ingredient], right-aligned and stacked on mobile.
  - The footer's submit targets whichever form is showing, through the `form` attribute.
  - The checkbox row uses the label-wraps-control pattern from the grocery meal selection dialog.
  - Both forms stay mounted so toggling never loses input. Ticking Save to Catalog seeds the Catalog form with the log-only form's name and macros.
  - Editing a Catalog ingredient shows no checkbox.
- **Catalog ingredient form.** Gains a form id prop and a hide-actions prop (dialog mode only), so a host footer can submit it. It gains a values callback, so the Log decides what saving means. Default behaviour is unchanged.
- **Drag sensors (Log page only).**
  - Mouse: starts after 5 px of movement.
  - Touch: starts after 300 ms with an 8 px tolerance.
  - Keyboard: the default keyboard sensor.
  - Meal rows also suppress the iOS long-press callout and text selection.
- **Placeholder icon.** The recipe image placeholder shows `custom-meal.svg` for every meal without a photo. This comes from the custom-meal icon branch plus the follow-up that makes the icon universal. The icon is excluded from the ingredient icon picker.

### Prototype shapes worth keeping

These came from the prototype and encode the editor's state precisely:

```ts
type Meal = {
  id: string;
  kind: "recipe" | "custom";
  /** Recipe meals keep the recipe name; custom meals use `name` (null → "Custom lunch"). */
  recipeName: string | null;
  name: string | null;
  rows: Array<{ key: string; ingredientId: string; unitId: string; amount: number | null }>;
};

type IngredientDialogTarget =
  | { mode: "create"; initialName: string } // from a row's "Create <name>"
  | { mode: "edit"; ingredient: { id: string; source: "catalog" | "log-only" } };

// Editor target in the sheet: pick a meal, edit a new (unsaved) meal, or edit a saved one.
type EditorTarget =
  | { type: "pick"; mealType: LogMealType }
  | { type: "new"; mealType: LogMealType; meal: Meal }
  | { type: "edit"; mealId: string };
```

Dialog rules, from the prototype:

- **Create:** Save to Catalog starts unticked. Ticked submits the Catalog form; unticked submits the log-only form.
- **Edit a log-only ingredient:** starts unticked. Ticking it promotes the ingredient.
- **Edit a Catalog ingredient:** no checkbox; the Catalog form only.

## Testing Decisions

Good tests here check what a person sees or what the database ends up holding, through public interfaces. They don't assert on class names, internal state or call order (AGENTS.md). For visual states, use `data-*` attributes, roles, ARIA and text.

Proposed seams, highest first. These need confirming before implementation starts.

1. **Primary seam: Log meal writes, read back through the Log read model.** Each scenario calls a write operation, reads the day back, maps it with the view model, and asserts on the resulting slots and meals. Scenarios:
   - save
   - move
   - duplicate, including independent log-only copies
   - remove, including orphan cleanup
   - create, update and promote a log-only ingredient
   - planned-meal placement
   - the migration of loose rows into a custom meal

   Two layers:
   - The mocked-transaction style of the existing Log DB tests, for fast coverage.
   - A disposable-Postgres integration test for the migration, the nullable category and the cascade. Prior art: the rolling-meals Postgres tests, which only run behind the explicit disposable-database flags.
2. **Server actions.** A thin layer of action tests covers ownership, validation errors and revalidation. Prior art: the existing Log action tests.
3. **Component behaviour (Vitest, React Testing Library).** Cover the sheet and dialog flows by role and text:
   - Add opens the pick list with New custom meal first.
   - Picking a recipe adds a meal.
   - Create from a row opens the dialog prefilled.
   - The log-only form shows a message per field on submit.
   - Ticking the checkbox carries the typed values over.
   - Editing a Catalog ingredient shows no checkbox.
   - Save to Catalog is unticked by default.

   Prior art: the ingredient rows, ingredients form and presets dialog tests.
4. **Page view (Playwright).** One mobile-viewport view test of the Log page:
   - Open a slot, add a custom meal, create a log-only ingredient, save.
   - The slot then shows the meal and the updated macros.
   - The pinned footer and the dialog footer are visible and reachable.

   Prior art: the existing view tests.

Pre-existing issue: the Log day view component test crashes with an out-of-memory error even on main. Fix it, or work around it, before adding to that file.

Mandatory after every change: `npm run lint-dev && npm run typecheck`.

## Out of Scope

- Label photos, barcode scanning and external food databases.
- Reusable custom meals beyond duplicating from the Log (no custom-meal library or templates).
- Log-only ingredients in Usuals, recipes, planner custom meals or groceries.
- Units other than g and ml for log-only ingredients.
- Household members accessing their own logs. Logging stays per person, recorded by the account owner.
- Changing how Catalog ingredients are shared (they stay per user).
- Partial macros. Every custom ingredient needs calories, fat, carbs and protein.
- Persisted ordering controls beyond append-on-add and append-on-move.

## Further Notes

Open decisions, flagged during prototyping and not yet settled:

1. **Discard changes.** Should closing the sheet or editor with unsaved edits ask "Discard changes?"? The prototype closes silently.
2. **Unsaved new meal on desktop.** With Cancel removed, a new unsaved custom meal stays in the desktop editor until another meal is opened. Decide whether switching away should discard it.
3. **Planned meals after a drop.** Does a planned meal leave the planned-meals pool once it's logged?
4. **Required-field messages.** An empty nutrition field shows the validation library's default text ("Invalid input: expected number, received undefined"), in both the Catalog form and the log-only form. Add required messages such as "Enter calories" to the shared schema. That changes the Catalog form too.
5. **Caption copy.** Since duplicated meals copy log-only ingredients, does "Only in this meal" still describe a log-only ingredient accurately?
6. **Placeholder label.** "Eat your greens" sits under the placeholder where labels are shown. Decide whether it should change now that the icon is a cloche.
7. **Meal row polish.** Combined pass on the meal row's hover, focus and touch actions (deferred by request).
8. **Badge override.** Drop the compact badge override on the real Log recipe card so its badges match the slot card's default size.
9. **DESIGN.md.** Ask before recording the slot card, the bottom-sheet rule (meal editor in a sheet below `sm`, beside the slots on desktop) and the "log only" descriptor.

Existing patterns to follow:

- The current Log editor row schema and row messages.
- The recipe editor's create-ingredient dialog sizing.
- The bordered fixed header of the Usuals management dialog.
- The grocery meal selection dialog's checkbox row.
- The planner's custom-meal placeholder.

The real `IngredientForm` dialog mode still uses a large title and a left-aligned [Create][Cancel] row, which differs from every other app dialog. With the new form id and hide-actions props, the recipe editor's dialog can adopt the shared header and footer too.
