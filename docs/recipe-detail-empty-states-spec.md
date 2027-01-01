# Recipe detail empty states spec

Decided from a throwaway prototype (1 January 2027) at `/proto/recipe-empty-states/[recipe]`, which renders a real recipe with its ingredients, instructions or both removed. Direction: **Section** with an outline action. Builds on [empty-states-spec.md](./empty-states-spec.md) and reuses its `EmptyState` component.

## Problem Statement

When a recipe has no ingredients, no instructions or neither, recipe detail just leaves that part out. The household member sees:

- A recipe without ingredients has no Ingredients heading, and the right column under Meals is blank. Nothing says the ingredients are missing rather than still loading.
- A recipe without instructions leaves the left column under Meals blank, with Ingredients floating alone on the right.
- A recipe with neither ends right after Meals, so it looks cut off.
- People still shows 0 kcal with no reason given, because the nutrition comes from ingredients that don't exist.
- The only way to fill the gap is Edit recipe in the overflow menu, which is out of sight when you're looking at the empty area.

Every other empty area in the app now uses the shared `EmptyState`. Recipe detail is one of the few places still left blank.

## Solution

When ingredients or instructions are missing, recipe detail shows the section heading as usual, with a section-size `EmptyState` underneath, in the same column the content would fill:

- **No ingredients**: an Ingredients section with the empty state in the right column (on phones, in the usual Ingredients position).
- **No instructions**: an Instructions section with the empty state in the left column, above Notes.
- **Neither**: both sections, each with its own empty state in its own column.

Each empty state says what's missing, what adding it gets you, and has one **outline** action that opens the recipe editor. The page keeps its layout whatever the recipe contains, so an empty recipe reads as unfinished, not broken.

| Section | Icon | Title | Description | Action |
| --- | --- | --- | --- | --- |
| Ingredients | Carrot | No ingredients yet | Add ingredients to get nutrition, portions and grocery lists. | Add ingredients |
| Instructions | ListOrdered | No instructions yet | Add steps to follow while you cook. | Add instructions |

## User Stories

### Seeing what's missing

1. As a household member opening a recipe with no ingredients, I want an Ingredients section that says there are no ingredients yet, so that I know they're missing and not still loading.
2. As a household member opening a recipe with no instructions, I want an Instructions section that says there are no instructions yet, so that I know the steps were never added.
3. As a household member opening a recipe with neither, I want both sections to say what's missing, so that the page doesn't look cut off after Meals.
4. As a household member, I want the headings to stay where they normally are, so that I find Ingredients and Instructions in the same place on every recipe.
5. As a household member on desktop, I want the empty state in the column the content would fill, so that the two-column layout stays balanced.
6. As a household member on a phone, I want the empty states in the usual section order (Ingredients, then Instructions, then Notes), so that the page reads the same as a filled recipe.
7. As a household member, I want the empty state to say what adding ingredients gets me (nutrition, portions, grocery lists), so that I understand why the 0 kcal in People matters.
8. As a household member, I want the empty state to say what instructions are for, so that I know why they're worth adding.
9. As a household member with notes but no instructions, I want Notes to stay below the Instructions empty state, so that my notes don't move.

### Fixing it

10. As a household member, I want an Add ingredients action inside the Ingredients empty state, so that I can fix it without looking for the overflow menu.
11. As a household member, I want an Add instructions action inside the Instructions empty state, so that I can add steps from where I noticed they're missing.
12. As a household member, I want these actions to open the recipe editor, so that I add the content where the rest of the recipe is edited.
13. As a household member seeing two empty states side by side, I want both actions outlined, so that neither competes with the page's header action.
14. As a household member viewing an archived recipe, I want the actions to stay, because archived recipes are still editable.

### Consistency

15. As a household member, I want these empty states to look like the other section empty states in the app, so that I recognise them straight away.
16. As a household member, I want grey Lucide icons, so that these states look as calm as every other empty state.
17. As a household member using dark mode, I want the empty states to use the same theme roles as the rest of the page.
18. As a household member, I want a filled recipe to look exactly as it does today, so that nothing changes for recipes that have content.
19. As a household member with ingredients but no instruction steps that reference them, I want the Instructions section to behave as it does today, so that only truly missing sections show an empty state.

### Accessibility

20. As a screen-reader user, I want each empty state announced as a status, so that I hear what's missing.
21. As a screen-reader user, I want the section headings kept, so that I can jump to Ingredients or Instructions by heading and hear that they're empty.
22. As a screen-reader user, I want the empty-state icons hidden, so that I don't hear meaningless icon names.
23. As a keyboard user, I want the actions to be real links with the usual focus ring, so that I can reach and open the editor.
24. As a touch user, I want the actions to keep the Button primitive's coarse-pointer height, so that they're easy to tap.
25. As a household member on a narrow phone, I want the empty states to fit without horizontal scrolling.

## Implementation Decisions

- **No new component.** The Ingredients and Instructions sections on recipe detail stop returning nothing when their list is empty. Instead each renders its normal heading with the existing `EmptyState` at `section` size underneath.
- Condition: Ingredients is empty when the recipe has no ingredient rows. Instructions is empty when the recipe has no instruction steps. The conditions are independent, so "neither" is both empty states at once. The page grid, column spans and mobile order stay as they are.
- The action is `Button asChild` wrapping a `Link` to the recipe's edit route, **outline variant, default size**. This overrides the empty-states spec's "first use → primary" rule for recipe detail, because two primary buttons can sit side by side and the page already has a header action. Outline is what the system already uses for every empty-state action that isn't primary.
- The editor has no section anchors, so both actions open it at the top. Adding anchors is out of scope.
- Copy is exactly as in the Solution table. The description is one sentence ending with a period, following the Copy rules in DESIGN.md.
- The action stays on archived recipes, matching the overflow menu's Edit recipe.
- People, Cooking for, Meals and the Add to log header action behave as they do today.
- Record the decision in DESIGN.md (the `EmptyState` entry or the recipe detail layout paragraph) and add a row to the call-site list in the empty-states spec.

## Testing Decisions

- A good test checks what the user sees and can do: headings, status regions, text and link targets. It doesn't assert Tailwind or design-system class names (AGENTS.md). Use role and text queries. If size matters, use `EmptyState`'s `data-size`.
- **One seam: the existing recipe page component test**, which renders the real recipe page inside the recipe page provider with mock recipes. No new seam.
  - No ingredients: the Ingredients heading and a status with "No ingredients yet" are present. "Add ingredients" is a link to the recipe's edit route. Instructions still render.
  - No instructions: the Instructions heading and a status with "No instructions yet" are present. "Add instructions" links to the edit route. Ingredients and Notes still render.
  - Neither: both statuses are present.
  - Filled: no empty-state status is rendered. Existing tests cover this; add one assertion.
  - Archived with no ingredients: the Add ingredients link is still present.
- `EmptyState`'s own co-located test already covers the status role, hidden icon and `data-size`. Don't repeat it.
- Prior art: the recipe page test's archived-recipe cases (status and link queries), the log pool and saved lists tests from the empty-states work.
- Finish with `npm run lint-dev && npm run typecheck`, `npm run design:check -- --ci`, and the recipe page Vitest file.

## Out of Scope

- The 0 kcal and 0g nutrition in People when there are no ingredients. It stays as it is.
- Meals and Cooking for behaviour when there are no ingredients.
- Notes: a recipe without notes still shows no Notes section. A missing note is an optional absent value, not an empty state.
- Instruction steps that have no linked ingredients (they keep showing no badges).
- Anchors or deep links into the editor's Ingredients or Instructions sections.
- Recipe editor empty states.
- The add-to-log dialog for recipes without ingredients, which already has its own inline state.

## Further Notes

- Prototype directions compared: **Section** (chosen by the user), **Inline** (compact dashed row under the heading), **Quiet** (muted sentence with a link, the empty-states spec's treatment for absent values) and **Combined** (one full-width block for "neither", with no section headings).
- The prototype first used primary actions, following the empty-states spec. The user switched to outline after seeing them.
- Delete the prototype route once this ships. The decision record lives here.
