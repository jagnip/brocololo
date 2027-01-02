# Spec: One-step Add and Edit meal panel on the Log

Status: implemented. The prototype it came from has been deleted.

This spec comes from the `/proto/log-add-picker` prototype (six rounds, variant **Recipes only**) and a grilling session. The prototype (`/proto/log-add-picker`) was deleted with the implementation; this spec and the decision record under Further Notes are what remain.

## Problem Statement

When you log what you ate, you can pick a recipe or give the meal a custom name. But if you only want to log ingredients, the Log makes you click "New custom meal" first, and the meal name feels required even though an unnamed meal already displays as "Custom lunch".

Other problems with the current panel:

- Picking a recipe saves it to the log straight away, so closing the panel doesn't undo anything.
- Once a recipe is picked, there's no way to switch to another recipe or turn the meal into a custom one. The backend refuses both.
- Save sits in the body, so with many ingredients you scroll to reach it.
- Ingredient names are cut off in the one-line row, at every width.
- A missing ingredient turns the amount field red instead of the ingredient field.
- The panel body is padded differently from its header on desktop.
- Joined controls drop the field shadow on every segment after the first.

## Solution

Add opens one panel, straight into the meal editor. There is no pick step.

- The title is "Add to {meal}" and the description is "Choose a recipe or add ingredients."
- At the top, an optional **Meal** field searches recipes. Picking one fills the ingredient rows. You can skip it and just add ingredients, or type a name for a custom meal.
- Ingredients are added as rows, with Add ingredient below them.
- A sticky footer holds Cancel and **Add to {meal}**. Nothing reaches the log until you press it. Cancel, ✕ and Escape discard everything.

Editing a logged meal opens the same panel, titled "Edit {meal}", with **Update meal** in the footer. Changing the recipe, or clearing it to make the meal custom, now works on a saved meal.

Ingredient rows use a two-line layout: the ingredient gets the full width, and the amount and unit sit below it as one joined control next to delete.

Two design-system fixes ship with this work:

- Task panel content gets the header's padding.
- Joined controls keep the field shadow on every segment.

## User Stories

### Opening the panel

1. As a person logging a meal, I want Add on a meal card to open the editor straight away, so that I can start logging without choosing a mode first.
2. As a person logging a meal, I want the panel to say "Add to snack" and "Choose a recipe or add ingredients.", so that I know what I'm adding to and what my options are.
3. As a person logging a meal, I want the title and description to stay the same whatever I do in the panel, so that the panel doesn't seem to change under me.
4. As a person logging a meal, I want to close the panel with ✕, Escape or Cancel at any point, so that I'm never stuck in it.
5. As a phone user, I want the panel to open as a bottom drawer, and as a desktop user as a right-hand sheet, so that it matches the other task panels.

### The Meal field

6. As a person logging a meal, I want a Meal field marked optional at the top of the panel, so that I know I don't have to pick a recipe.
7. As a person logging a meal, I want the empty Meal field to show "Custom snack" as its placeholder, so that I know how an unnamed meal will appear.
8. As a person logging a meal, I want the Meal field to search only my recipes, so that ingredient results don't get mixed in with meals.
9. As a person logging a meal, I want the Meal field to list the same recipes the current picker offers (repository recipes only), so that nothing I could log before goes missing.
10. As a person logging a meal, I want picking a recipe to fill the ingredient rows with its ingredients, so that I can adjust amounts before saving.
11. As a person logging a meal, I want the caption "Pick a recipe to replace ingredients below." under the Meal field, so that I know picking a recipe overwrites the rows.
12. As a person logging a meal, I want picking another recipe to replace the rows with the new recipe's ingredients, so that I can correct a wrong pick.
13. As a person logging a meal, I want clearing the Meal field ("Clear meal") to keep the current rows as a custom meal, so that I don't lose ingredients I've adjusted.
14. As a person logging a meal, I want to type a name in the Meal field and choose `Name it "…"`, so that I can name a custom meal if I want to.
15. As a person logging a meal, I want naming a meal that came from a recipe to turn it into a custom meal and keep its rows, so that I can rename a tweaked recipe.
16. As a person logging a meal, I want an unnamed custom meal to appear as "Custom {meal}" in the log, so that I never have to invent a name.
17. As a person searching for a recipe that doesn't exist, I want to see "No recipe found", so that I know to add ingredients or name the meal instead.

### Ingredient rows

18. As a person logging ingredients, I want each row's ingredient to take the full width of the panel, so that long names and their descriptions aren't cut off.
19. As a person logging ingredients, I want the amount and unit as one joined control below the ingredient, with delete at the trailing edge, so that the row reads "what, then how much".
20. As a person logging ingredients, I want Add ingredient below the rows, so that the control for adding sits where the new row appears.
21. As a person logging ingredients, I want the panel to scroll down after I add an ingredient, so that I can keep adding without scrolling myself.
22. As a person with a very long ingredient name, I want it to end in an ellipsis with the full name on hover, so that the row keeps a steady height and I can still read it.
23. As a person entering amounts, I want an unusually precise amount (such as 66.666666) to display rounded, so that it fits the field.
24. As a person entering amounts, I want the empty amount placeholder not to look like a real zero, so that I can tell an empty field from a value.
25. As a person using 200% text size, I want the amount row to wrap rather than push delete out of view, so that I can still remove a row.
26. As a person who hasn't added anything yet, I want the existing inline empty state above Add ingredient, so that I know what to do first.

### Validation

27. As a person saving a row with no ingredient and no amount, I want both fields outlined in red and "Select an ingredient and an amount" below them, so that I see everything that's missing at once.
28. As a person saving a row with no ingredient but a valid amount, I want only the ingredient outlined in red and "Select an ingredient", so that the error points at the right field.
29. As a person saving a row with an ingredient but no amount or 0, I want only the amount outlined in red and "Enter an amount greater than 0", so that I know exactly what to fix.
30. As a person saving a row without a unit, I want only the unit outlined in red and "Select a unit", or "Select a unit and an amount" when both are missing, so that unit errors follow the same pattern.
31. As a person fixing errors, I want errors to appear only after I press the save button, and then to update as I fix each field, so that I'm not warned while still typing and the red goes away as soon as a field is right.

### Saving and cancelling

32. As a person logging a meal, I want the primary action to say "Add to snack", so that the button names the outcome.
33. As a person logging a meal, I want the footer to stay visible while the rows scroll, so that I can save a long meal without scrolling to the bottom.
34. As a phone user, I want Cancel and the primary action to fill the footer's width, so that both are easy to tap.
35. As a desktop user, I want Cancel and the primary action as regular buttons at the trailing edge of the footer, so that the panel looks like the other task panels.
36. As a person logging a meal, I want nothing added to the log until I press the primary action, including after picking a recipe, so that I can back out at any time.
37. As a person backing out, I want Cancel, ✕ and Escape to discard the draft without a confirmation, so that closing is one step.
37a. As a person building a meal, I want the meal card's totals to stay as logged until I press the primary action, so that the numbers always describe what is in my log. (The panel's own badges show the draft.)
38. As a person adding a meal, I want the new meal to appear at the end of its meal card with updated totals after saving, so that I can see it was logged.
39. As a phone user typing an amount, I want the footer to stay above the keyboard, so that I can save without dismissing the keyboard.
40. As a person saving, I want the button to show a pending label and ignore extra presses, so that I don't log the same meal twice.
41. As a person whose save failed, I want the panel to stay open with my rows and an error toast, so that I can try again without re-entering anything.

### Editing a logged meal

42. As a person correcting a logged meal, I want tapping it to open the same panel titled "Edit snack", so that the panel looks the same however long or unusual the meal's name is.
43. As a person correcting a logged meal, I want the primary action to say "Update meal", so that I know I'm changing an existing entry.
44. As a person correcting a logged meal, I want the Meal field to show its recipe, its custom name, or the "Custom snack" placeholder, so that I can see what it is.
45. As a person correcting a logged meal, I want to switch it to a different recipe, so that I can fix a wrong pick after saving.
46. As a person correcting a logged meal, I want to clear its recipe and keep it as a custom meal with the same rows, so that I can log a tweaked version.
47. As a person correcting a logged meal, I want it to keep its place among the other meals when I change its recipe, so that the day's order doesn't shuffle.
48. As a person correcting a planned meal, I want changing its recipe or making it custom to unlink it from the plan, so that the plan no longer counts it as eaten as planned.
49. As a person correcting a logged meal, I want Cancel to leave the saved meal exactly as it was, so that opening it to check is safe.

### Quick logging outside the panel

50. As a person with daily habits, I want tapping a Usuals chip to keep logging instantly, so that my one-tap routine still works.
51. As a person following the plan, I want dragging a Planned meal card into a meal to keep logging instantly, so that placing planned meals still takes one gesture.

### Design-system consistency

52. As a person using any task panel, I want its content aligned with the header and footer, so that the panel looks deliberate.
53. As a person using a segmented control, a Usuals chip or the amount and unit control, I want every segment to have the same subtle shadow as a standalone field, so that the controls don't look half flat.
54. As a person using any searchable select with an error, I want it to show the same red border as other fields, so that errors look the same everywhere.

## Implementation Decisions

### Domain vocabulary

This spec uses the terms from the Log custom meals spec:

- **Meal**: one item in a slot, either a recipe meal or a custom meal.
- **Custom meal**: a meal built from ingredient rows, with an optional name.
- **Slot**: one person, date and meal type; shown as a meal card.

In UI copy, `{meal}` is the slot's meal type label in lowercase ("breakfast", "snack").

### Log DB module: changing a saved meal's identity

- **Save meal** accepts a changed kind or source recipe for an existing meal instead of throwing `MEAL_IDENTITY_CHANGED`.
- The meal is updated in place and keeps its id and position. The change sets:
  - kind and source recipe
  - custom name: kept only for custom meals, cleared for recipe meals
  - plan slot: cleared (the meal is unlinked from the plan)
  - ingredient rows: replaced, as today
- Switching to a recipe still checks that the recipe is owned by the user, the same check used when a recipe meal is created.
- A save whose kind and source recipe are unchanged behaves exactly as today. It keeps its plan slot and updates only the name and rows.
- The existing ownership, unit and log-only ingredient checks, and orphan cleanup, are unchanged.

### Log meals panel

- **Add no longer saves on pick.** Picking a recipe fills the editor draft, and the only write happens when the primary action is pressed. The immediate recipe-pick save in the panel is removed. Usuals chips and Planned meal drag keep their immediate writes.
- **No pick step.** Add opens the meal editor with an empty custom draft for the slot. The separate Log meal picker step and its "New custom meal" entry are removed from this flow.
- **Panel copy.**

  | Mode | Title | Description | Primary action | Pending label |
  | --- | --- | --- | --- | --- |
  | Add | Add to {meal} | Choose a recipe or add ingredients. | Add to {meal} | Adding… |
  | Edit | Edit {meal} | Choose a recipe or add ingredients. | Update meal | Updating… |

  The existing titles follow the "Edit …" pattern (Edit usual, Edit ingredient, Edit batch). Most primary buttons follow "Save {thing}" (Save meal, Save batch, Save plan); "Update meal" is a deliberate choice for the Log.
- **The Meal field** composes the existing `SearchableSelect`:
  - Label: "Meal", marked with the `optional` prop.
  - Options: the repository recipes the current picker lists (plan-idea options were never listed there and stay out). A saved recipe meal whose recipe is no longer offered (archived) still shows by its saved title. No ingredients.
  - Placeholder "Custom {meal}", search placeholder "Search recipes or type a name…", empty label "No recipe found", clear label "Clear meal".
  - The create option is `Name it "{term}"`.
  - A persistent caption below the field, in muted `type-caption`: "Pick a recipe to replace ingredients below."

  The editor draft's transitions, from the prototype:

  ```ts
  // Picking a recipe: rows are replaced, the name is dropped.
  applyRecipe(picked) → { kind: "RECIPE", recipeId: picked.id, name: "", rows: recipeRows(picked) }
  // Clearing the field: rows are kept, the meal becomes unnamed custom.
  toCustom()          → { kind: "CUSTOM", recipeId: null, name: "", rows }
  // Name it "…": a recipe draft becomes custom first, then takes the name; rows are kept.
  nameIt(term)        → { kind: "CUSTOM", recipeId: null, name: term.trim(), rows }
  ```
- **Footer.** The primary action moves out of the body into the `TaskPanel` footer:
  - Cancel comes first, then the primary action.
  - On phones they sit in a two-column grid that fills the footer. On desktop they are right-aligned at their natural width.
  - The phone keyboard handling (pinned actions, visual-viewport height) moves from the body's action row to the footer.
- **Closing.** Cancel, ✕ and Escape discard the draft with no confirmation. On Edit, the saved meal is untouched.
- **Scroll on add.** When the row count or the number of filled rows grows, the editor scrolls its own scroller to the end. It scrolls smoothly unless reduced motion is on. The editor scrolls its scroller directly because `scrollIntoView` is unreliable in iOS sheets.
- **Toasts** keep today's pattern: short past-tense facts with no period. The add toast names the slot ("Added to snack") and the edit toast is "Meal updated". Errors keep the existing "Couldn't … Try again." sentences.

### Log ingredient rows

The rows switch to the **Two lines + joined** layout:

- Each row is a bordered card (`p-nest`, `gap-item`).
- Line 1 is the full-width ingredient `SearchableSelect`.
- Line 2 is a `ButtonGroup` holding the amount Input (`w-20`) and the unit Select (`w-28`, no inline clear), followed by the delete button at the trailing edge.
- Line 2 wraps (`flex-wrap`) so delete stays visible at 200% text size.
- The ingredient trigger label truncates with an ellipsis. The name span must be allowed to shrink, and the full name goes in a `title`.
- The displayed amount is rounded to at most two decimals. The stored value is not changed until the user edits it.
- The amount placeholder is not "0". Leave it empty, or use an example per the copy rules ("e.g. 100").

**Errors become per field.** The row error changes from one message to a result naming each invalid field plus one combined message:

| Ingredient | Unit | Amount | Invalid fields | Message |
| --- | --- | --- | --- | --- |
| missing | any | missing or ≤ 0 | ingredient, amount | Select an ingredient and an amount |
| missing | any | valid | ingredient | Select an ingredient |
| chosen | missing | missing or ≤ 0 | unit, amount | Select a unit and an amount |
| chosen | missing | valid | unit | Select a unit |
| chosen | chosen | missing or ≤ 0 | amount | Enter an amount greater than 0 |

Each invalid field sets `aria-invalid`, and the message is linked to the row's fields. Errors appear after the first save attempt and are recalculated on every change after that.

### Design-system changes (components)

- **`ButtonGroup`** (approved): remove the horizontal orientation's rule that strips the shadow from every segment after the first. Every segment keeps its own `shadow-xs`. This affects SegmentedControl, the Log Usuals chips and the amount and unit control. It was checked in the prototype's Storybook "ButtonGroup shadow" Before and With fix stories.
- **`SearchableSelect`** (approved): support `aria-invalid` on the field. Its shell then shows `border-destructive`, matching Input, Select and the hero field group. This is the field-primitive exception DESIGN.md allows for shared field rules.
- **`TaskPanel`**: add a `TaskPanelSection` part. It has `p-sheet` built in, so content lines up with the header and footer, and an optional separator for a full-width bottom rule. Move the Log meal editor and the Saved list Browse items panel onto it. Today the Log editor uses `px-4 md:px-6`, which is 24px against the header's 16px on desktop.

### Design-system changes (docs)

- In DESIGN.md's `TaskPanel` entry, replace "caller-padded content" with: "Content goes in `TaskPanelSection`, padded `p-sheet` to match the header and footer; sections may be separated by full-width rules."
- Add this rule to DESIGN.md: "A task panel's primary action sits in its footer and stays visible while the content scrolls: full width in the phone drawer, a regular button at the trailing edge of the desktop sheet. Cancel sits before it. Actions that add to the content, such as Add ingredient, stay in the body below what they add to."
- Update the Task panel row in the design-system patterns doc to match.
- Record the Log add-meal behaviour in DESIGN.md's Log section: one step, the Meal field with recipes only, nothing saved before the primary action, and the rejected options under Further Notes.

### Delivery

- One branch and one PR, in separate commits:
  1. design-system fixes (ButtonGroup, SearchableSelect, TaskPanelSection and docs)
  2. the Log DB identity change
  3. the Log panel and rows
- Delete the prototype route, its stories and stress fixtures in the same PR. Put the decision record (what was chosen and what was rejected) in the PR description.

## Testing Decisions

Good tests check what a person sees or what the database ends up holding, through public interfaces. They don't assert on Tailwind or design-system class names, internal state or call order (AGENTS.md). For visual states, use `aria-invalid`, `data-*` attributes, roles and text.

Proposed seams, highest first. **Confirm these before implementation starts.**

1. **Log meals panel component (primary seam).** Vitest with React Testing Library, driving the panel through roles and text. This one seam covers most of the stories:
   - Add opens the editor with "Add to snack" and the description, with no pick step.
   - Picking a recipe fills the rows and writes nothing.
   - Cancel, ✕ and Escape after picking a recipe and adding a row write nothing, and the slot stays empty. The prototype already proved this scenario.
   - Pressing the primary action calls save once with the draft.
   - Clearing the Meal field keeps the rows. `Name it "…"` sets the custom name.
   - Edit shows "Edit snack" and "Update meal". Switching the recipe saves the new identity.
   - The per-field errors from the table above: `aria-invalid` on the right fields and the combined message, clearing as fields are fixed.
   - Prior art: the existing Log meals panel, ingredient rows and meal picker tests.
2. **Log DB module.** Call save meal with a changed identity and check the saved meal:
   - recipe to another recipe
   - recipe to custom
   - custom to recipe
   - same id and position, plan slot cleared, rows replaced, name cleared for recipe meals
   - the unchanged-identity path still keeps its plan slot
   - an archived or foreign recipe is still refused

   Prior art: the mocked-transaction style of the existing Log and Log meal DB tests.
3. **Primitives (small).**
   - `SearchableSelect` exposes `aria-invalid` on its trigger when invalid.
   - `TaskPanelSection` renders its slot. It needs a `data-slot` attribute; assert on that, not its padding.
   - The ButtonGroup shadow is purely visual, so it is checked visually (the Storybook stories), not asserted.
   - Prior art: the task panel test.
4. **Page view (Playwright, phone viewport).** Vaul's drawer doesn't run in jsdom, so the phone footer can only be checked here. One view test:
   - Open a slot, add ingredients until the body scrolls, and check the footer stays visible.
   - Check Cancel and the primary action fill the width.
   - Save, and check the meal appears.

   Prior art: the existing view tests.

Pre-existing issue from the last Log spec: the Log day view component test ran out of memory even on main. Check whether it still does before adding to that file.

Mandatory after every change: `npm run lint-dev && npm run typecheck`, then `npm run design:check`, and `npm run design:check -- --ci` before handoff.

## Out of Scope

- Whether "to taste" should need an amount. The backend still requires a positive amount for every unit.
- Reusing the Two lines + joined rows on the recipe page Ingredients section, including the white or no background question. That is a follow-up.
- Usuals chips and Planned meal drag: they keep logging instantly.
- The ingredient brand and descriptor limits (100 characters), and adding a maximum length to ingredient names.
- Any change to how meals are moved, duplicated or removed.

## Further Notes

**Rejected in the prototype (record in the PR):**

- **One search, pick step first.** Adding took two steps, and the "+ Add ingredients" row confused people.
- **Meal field searching recipes and ingredients.** A field labelled "Meal" that finds ingredients reads oddly.
- **Renamed label ("Recipe or ingredient").** Clunky, and it still mixes two kinds of result.
- **Split search.** Two controls for one decision.
- **Editor first with a separate name input, or a basket of picks.** Both added fields without removing a step.
- **Row layouts:**
  - Current one line: names cut off.
  - Two lines with separate controls: loose.
  - Joined amount on one line: names collapse at 320px and on touch.
  - Text rows: not editable in place.

**Open item from the stress test:** at 200% text the second row line overflowed in the prototype. The fix is `flex-wrap` (above). Verify it at 320px with touch-size controls.
