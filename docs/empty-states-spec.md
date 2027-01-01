# Empty states spec

Decided from a throwaway prototype (31 December 2026 – 1 January 2027, since deleted; it is in git history before the commit that removed `app/(main)/proto/empty-states`). Direction: **Dashed**, with grey Lucide icons. The full inventory, with source lines, is in the "Empty states review" section of [design-system-review.md](./design-system-review.md).

## Problem Statement

When a list, page or panel in Turniply has nothing to show, the household member sees a different design almost every time. There are 27 reachable empty states drawn 9 different ways: dashed blocks, solid shadowed cards, centered cards, plain grey sentences and captions. Titles use four different styles. Some explain what to do next and offer a button; others only describe the problem, or say nothing useful at all.

Concretely, the user runs into:

- Empty states that look like errors or unfinished UI next to ones that look designed, sometimes one tab apart (Meal plan vs My recipes).
- "No matches" results that sometimes offer Clear filters (Catalog) and sometimes don't (Recipes, Saved lists, the grocery list).
- Copy that misleads. Searching for a recipe inside a plan slot and finding nothing says "No active recipes · Create a recipe to start your collection", as if the user had no recipes at all. Groceries with no plans talks about scheduling meals and never says that grocery lists come from a plan.
- Leftover internal vocabulary ("pool", "shared date range", "family member").
- A coloured ingredient illustration on one empty state when every other one uses a grey icon.
- Screen readers announce only 10 of the 27 states as status changes.

## Solution

Every empty collection uses one shared **EmptyState** component with one anatomy: a grey Lucide icon in a muted circle, a title, a one-sentence description and at most one action. It is drawn as the documented dashed block at three sizes:

- **Page**: the empty state is the page's whole content, under its filters at most.
- **Section**: one region of a page or panel is empty, under its own heading.
- **Inline**: inside a dialog, form or editor, next to the controls that would fill it.

The copy and action follow from what kind of empty it is:

- **First use** (nothing exists yet): "No {things} yet". The action creates the thing, using the same label as the page's header action.
- **No matches** (filters or search excluded everything): "No {things} match {these filters | your search}", with the SearchX icon and an outline Clear action.
- **Completion** (everything is done): says what finished and how to review it, with an optional outline action.
- **Blocked** (a prerequisite is missing): names the missing prerequisite, and the action goes to it.

The user sees the same shape everywhere, always knows why the area is empty, and gets the right next step.

## User Stories

### Consistency

1. As a household member, I want every empty page to look the same, so that an empty state reads as "nothing here yet" rather than as a broken screen.
2. As a household member, I want empty states inside dialogs and side columns to be smaller than full-page ones, so that they don't dominate a small space.
3. As a household member, I want every empty state to use a calm grey icon, so that none of them looks more important or more playful than the others.
4. As a household member, I want every empty state's title in the same type style, so that it never looks like a page heading or an error.
5. As a household member, I want the same situation described the same way on every page, so that I learn the pattern once.
6. As a household member using dark mode, I want empty states to use the same theme roles as the rest of the app, so that they look right in both themes.

### First use

7. As a new household member with no meal plans, I want Meal plan to tell me I have no plans yet and offer Create plan, so that I can start straight away.
8. As a household member on All plans with no plans, I want the same empty state and button label as Meal plan, so that both places feel like the same product.
9. As a new household member with no recipes, I want My recipes to offer Create recipe inside the empty state, so that I don't have to find the header action, especially on my phone.
10. As a household member viewing Archived recipes with none archived, I want to be told that archived recipes appear here, with no action, so that I'm not pushed to archive something.
11. As a household member with no saved lists, I want Saved lists to offer New list inside the empty state, so that I can create my first list where I'm looking.
12. As a household member editing groceries with no saved lists, I want the library panel to offer New list with the same label as Saved lists, so that the same action has one name.
13. As a household member opening a saved list with no items, I want a clear "No items in this list" state with a way to add items, so that I know the list exists but is empty.
14. As a household member opening a selected list in the grocery editor with no items, I want a titled inline state pointing at the search above, so that I know how to fill it.
15. As a household member with no usuals, I want the Usuals dialog to say I have none yet and what usuals are for, so that I understand the feature.
16. As a household member adding a recipe to my log with no prefilled ingredients, I want one short sentence saying I can add rows or save without them, so that I'm not blocked.
17. As a household member editing a logged meal with no ingredients, I want an inline state saying what adding them does, so that I know why I'd bother.
18. As a household member viewing a batch with nothing in Storage, I want a quiet inline state beside the existing add button, so that the dialog stays compact.
19. As a household member with no rolling meals, I want Rolling meals to explain which meals will appear there, with the same icon treatment as other pages, so that the page doesn't look unfinished.

### No matches

20. As a household member whose recipe filters exclude everything, I want a Clear filters action, so that I can get back to my recipes in one tap.
21. As a household member searching for a recipe inside a plan slot and finding nothing, I want to be told that no recipes match my search, not that I have no recipes, so that I'm not misled into creating a duplicate.
22. As a household member whose Catalog search finds nothing, I want the title to name what's missing ("No items match these filters"), so that it reads like the other no-match states.
23. As a household member whose Saved lists search finds nothing, I want a Clear search action, so that I can see all my lists again.
24. As a household member whose grocery list filters hide every item, I want the same dashed no-match state with Clear filters that Catalog uses, so that it doesn't look like a stray line of text.
25. As a household member, I want every no-match state to use the same search icon, so that I can tell at a glance that my filters caused it.
26. As a household member, I want a no-match state only when filters or a search are actually active, so that I'm never offered Clear filters when there's nothing to clear.
27. As a household member viewing a saved list, I want "no items" and "no matches" shown as two distinct states, so that I know whether the list is empty or my filter is hiding things.
28. As a household member viewing Log Summary for a range with no entries, I want to be told to pick another date range or person, in the words the navigation uses, so that I know which control to change.

### Completion

29. As a household member who has bought everything on the grocery list, I want a calm "Everything's bought" state, so that I know I'm finished.
30. As a household member who has bought everything, I want a Show bought action inside the completion state, so that I can review purchases without hunting for the switch.
31. As a household member logging a day, I want the Planned meals column to say that all planned meals are logged when I've logged them all, so that I know I'm done.
32. As a household member, I want a completion state to look different in meaning, but not in shape, from a blocked state, so that "nothing left" and "nothing planned" aren't confused.

### Blocked

33. As a household member opening Groceries with no plans, I want to be told that grocery lists come from a meal plan and offered Create plan, so that I understand the dependency.
34. As a household member opening a plan's grocery list before generating it, I want to be told how to generate it and offered Go to plan, so that I can fix it in one step.
35. As a household member on Past grocery lists with none, I want to be told how lists are generated and offered Go to meal plan, so that I know where lists come from.
36. As a household member opening Generate grocery list on a plan with no ingredients, I want a titled inline state telling me to add meals with ingredients first, so that I know why nothing is selectable.
37. As a household member logging a day with no plan, I want the Planned meals column to say no meals are planned for that day, so that I know suggestions aren't missing by mistake.
38. As a household member opening an old plan-owned log that doesn't exist, I want to be pointed to Log instead of promised a log that will never appear, so that I can record intake.

### Accessibility

39. As a screen-reader user, I want every empty state announced as a status, so that I hear when filtering empties a list.
40. As a screen-reader user, I want empty-state icons hidden from assistive technology, so that I don't hear meaningless icon names.
41. As a keyboard user, I want empty-state actions to be real buttons or links with the existing focus ring, so that I can reach and trigger them.
42. As a touch user, I want empty-state actions to keep the Button primitive's coarse-pointer height, so that they're easy to tap.
43. As a screen-reader user, I want the Usuals empty state to be valid markup rather than stray text inside an empty list, so that I'm not told about an empty list.
44. As a household member on a phone, I want empty states to fit narrow screens without horizontal scrolling, so that I can read them in full.

### Maintenance

45. As a developer, I want one EmptyState component with a size and content API, so that I can't accidentally create a tenth treatment.
46. As a developer, I want the design docs to point to EmptyState instead of a copy-paste snippet, so that new screens use the component.
47. As a developer, I want the design validator to flag a hand-built dashed empty block or a `type-h1`, so that drift is caught while I edit, not in review.
48. As a developer, I want unreachable empty-state code deleted, so that nobody copies a dead pattern.
49. As an AI agent building a screen, I want EmptyState's component contract to say when not to use it (slot placeholders, absent values, combobox no-results), so that I pick the right pattern.
50. As a developer, I want the empty-state spacing tokens to have their own Use lines, so that I know what they're for.

## Implementation Decisions

### The component

- One new product component, **EmptyState**, composing the Button primitive. It is not a new primitive, and nothing in the immutable UI primitive folder changes.
- Before building it, confirm it's a genuinely new component (per AGENTS.md). The prototype and this spec are the case for it: no existing primitive or product composition covers the job.
- Props shape, trimmed from the prototype's normalized content type:

  ```ts
  type EmptyStateProps = {
    size: "page" | "section" | "inline";
    icon: LucideIcon;            // grey Lucide icon; never an ingredient illustration
    title: string;
    description: string;         // one sentence
    action?: ReactNode;          // at most one Button or Button asChild + Link
    grid?: boolean;              // spans all grid columns (replaces caller col-span-full)
  };
  ```

- No `className` or `style` passthrough. Layout needs like spanning a grid go through an explicit prop.
- The action is passed as a node, so callers keep their own Link, onClick and router behavior. Callers choose the Button variant following the kind rules below. EmptyState doesn't know the kind.
- The root always has `role="status"`. The icon wrapper is `aria-hidden`.
- The title is not a heading element, matching the documented composition. Pages already get their names from the header and breadcrumbs.

### Visual treatment (Dashed, as prototyped)

- **Page**: dashed border in the border role, card background, rounded-xl, `empty-x`/`empty-y` padding, centered. The icon circle is size-14 on muted with muted-foreground, holding a 24px icon. `type-title` title, `type-body-relaxed` muted description at max-w-sm, items spaced by `comfort`, text group spaced by `cozy`.
- **Section**: the same block at rounded-lg with the section-scale vertical padding (32px in the prototype) and a size-10 icon circle holding a 20px icon.
- **Inline**: a dashed row, rounded-md with `nest` padding and wrapping, holding a bare 16px muted icon, a `type-body` foreground title over a `type-caption` muted description, and an optional small action at the end.
- Icons are always grey Lucide icons in muted-foreground. The coloured ingredient illustration on My recipes is replaced with ChefHat.
- No arbitrary min-height. The My recipes `50vh` minimum is dropped.

### Tokens

- Give `empty-x` and `empty-y` their own description and Use lines in DESIGN.md frontmatter.
- Add a named token for the section-scale vertical padding (prototype value: 2rem) rather than using a raw scale step. Regenerate the theme after approval.

### Copy and kind rules

| Kind | Title | Icon | Action |
| --- | --- | --- | --- |
| First use | "No {things} yet" | Subject icon | Primary; creates the thing, same label as the header action |
| No matches | "No {things} match these filters" / "…your search" | SearchX | Outline "Clear filters" / "Clear search" |
| Completion | What finished ("Everything's bought") | CheckCheck | Optional outline review action |
| Blocked | The missing thing ("No grocery list for this plan") | Subject icon | Goes to the prerequisite |

- Descriptions are one sentence, in sentence case, ending with a period. No exclamation marks.
- Archived recipes and Rolling meals are first-use states with no action, because the user can't create these things from there.

### Call sites (23 inventory rows, 27 states)

Approved copy per state is the prototype's proposal content. Key changes:

- **Meal plan / All plans** share one state: "No meal plans yet", action Create plan. Remove the bespoke solid card from the All plans page.
- **Groceries with no plans** becomes its own blocked state: "No grocery lists yet / Grocery lists are generated from a meal plan. Create a plan first.", action Create plan. Remove the legacy Log branch from PlanCurrentEmpty.
- **Grocery list not generated**: "No grocery list for this plan", action Go to plan. This removes the app's only `type-h1`.
- **Past grocery lists**: "No past grocery lists", action Go to meal plan.
- **RecipeGridEmpty** becomes a thin wrapper choosing content for active, archived and no-match. First use gains Create recipe; no-match gains Clear filters and uses SearchX.
- **Plan slot recipe picker**: pass whether a search or time filter is active. With one active, show "No recipes match your search" with Clear filters, which resets the picker's search and time filter. Rendered at section size.
- **Catalog**: "No items match these filters". Show it only when filters are active; otherwise show a first-use state.
- **Saved lists**: first use gains New list, which opens the same dialog as the header action. No-match gains Clear search. Split Saved list detail's combined ternary into separate first-use and no-match states.
- **Grocery list**: the completion state uses "Everything's bought" with a Show bought action that turns on the existing switch. No matches becomes the dashed state with Clear filters.
- **Log**: the Planned meals column splits into completion ("All planned meals logged") and blocked ("No meals planned for this day"). Summary says "No entries in this range / Pick another date range or person." The plan-owned log points to Log.
- **Recipe detail**: missing ingredients and instructions each keep their heading with a section empty state and an outline action to the recipe editor. Decided separately in [recipe-detail-empty-states-spec.md](./recipe-detail-empty-states-spec.md).
- **Inline dialog/editor states** (batch Storage, Generate grocery list, Usuals, Add to log, log meal ingredients, library list items) use inline size. Move the Usuals state out of the `<ul>`.

### Deletions

- Delete the unreachable LogCurrentEmpty, StorageList, RollingMealsSection and ShoppingItemsList components and their tests, after confirming again that they have no callers.

### Docs and enforcement

- DESIGN.md Components gains an EmptyState entry. The patterns doc's copy-paste "Empty-State Composition" snippet is replaced by a pointer to the component and the kind table.
- The component contract lists when not to use it: slot placeholders (they keep the existing size-7 circle + Plus), absent values on a filled record (muted body text), combobox no-results (the primitive's empty label), and print summaries.
- Validator rules, reading from the system rather than a private list: a dashed border combined with `empty-y` padding outside EmptyState is an error that names EmptyState as the fix, and `type-h1` anywhere is an error naming `type-h2` / `type-title`. Existing occurrences go into the baseline until they migrate.
- Combobox empty labels are normalized to "No {things} found", plural with no period, in the same change or a follow-up (see Out of Scope).

## Testing Decisions

- A good test checks what the user sees and can do: text, roles, actions and their effects. It doesn't assert Tailwind or design-system class names (AGENTS.md). If a visual distinction needs testing, EmptyState exposes `data-size`.
- **Primary seam, EmptyState itself**, in a co-located Vitest component test. Check that it renders title, description and icon, that the root is a status region, that the icon is hidden from assistive technology, that it renders exactly the given action, and that `data-size` reflects the size.
- **Secondary seam, the existing feature component tests**, reused rather than given new seams. Update them for the new copy, then add behavior assertions:
  - Log pool tests: completion vs blocked copy.
  - Log day view tests: pool copy.
  - Log extras tests: Usuals empty copy, and that the status isn't inside a list.
  - Saved lists manager tests: first use offers New list; no-match offers Clear search, which restores the lists.
  - Saved list detail tests: first use and no-match are distinct statuses.
  - Grocery editor library shell tests: empty library copy and New list.
- **New behavior tests at existing components**:
  - The plan slot recipe picker shows the no-match state, not first use, when a search returns nothing, and Clear filters restores results. This is a regression test for the 🔴 bug.
  - The Catalog list shows Clear filters only when filters are active.
  - The grocery list completion action turns on Show bought and reveals bought items.
- Prior art: log pool, saved lists manager and saved list detail component tests (status-role and text assertions), Catalog page test, and the Log current page test (mocks PlanCurrentEmpty).
- Pages with providers or fetch (All plans, Past lists, grocery list for a plan) get a `__test-view__` Playwright check only if one already exists for that page. Otherwise the component-level tests cover them.
- Finish with `npm run lint-dev && npm run typecheck`, `npm run design:check -- --ci`, and the focused Vitest files.

## Out of Scope

- Slot placeholders and drop targets (empty planner slots, the planner column idle/failure state, empty log slots, "Drag to add"). They're a separate, already-consistent pattern. The "Drag to add" copy on touch is a separate follow-up.
- Absent values on filled records (no note, no adjustments, no ingredient details) and the Log print summary.
- Loading and error states, toasts and skeletons.
- Restyling any UI primitive, including Command's empty slot.
- The Open canvas and Row directions, which the prototype rejected.
- New illustrations or icon assets.
- Combobox empty-label wording beyond the punctuation and plural normalization.

## Further Notes

- The **Dashed** direction was chosen because 8 states already use it, so it's the smallest visual change. The size ladder fixes its known weakness: dashed boxes stacking in dialogs and side columns.
- **Open canvas** was rejected because page-level states float without an edge on wide screens. **Row** was rejected because it loses the centered "nothing here" read at page size.
- The user preferred grey Lucide icons to the coloured ingredient illustration, for every empty state.
- Open question carried from the review: whether first-use states should repeat the header action. This spec assumes yes, with the identical label, because the mobile header action is docked away from the content.
- The prototype has been deleted. The decision record lives here and in the design review.
