# Log Presets Implementation Plan

For step-by-step implementation, start with [the execution runbook](log-presets-execution-runbook.md). It fixes the proposed interfaces, task order, transaction behavior, and checkpoints for a model with limited context. This document remains the product and styling specification. The runbook resolves implementation details; it does not expand product scope.

## Goal

Let users save any named group of ingredients and repeatedly record it by count, entirely within Log. A preset is not a recipe, meal category, grocery list, or daily default.

The approved interaction reference is `public/log-presets-mock.html`. It is not a styling specification. Production must reuse the actual application components, typography, spacing, and responsive patterns instead of porting the mock's CSS or shell.

This document is a plan, not evidence of a shipped feature. Implement in the phases below, retaining existing meal logging throughout.

## Confirmed Scope

1. A preset can contain any ingredients and have any user-chosen name. Drinks and snacks are examples, not categories or restrictions.
2. Presets live only in Log. No Settings destination, sidebar child, separate management page, recipe record, or recipe-selector entry.
3. Edit presets opens a dialog for creating, editing, and deleting ingredient groups.
4. Presets appear below the existing daily nutrition summary and above the existing meal workspace.
5. Each count means exactly the preset's saved ingredient quantities. No recipe servings, member portion multiplier, or cooking-audience split applies.
6. Counts start at zero for each person and date. Changing a count directly records actual intake; there is no extra Log or confirmation button.
7. Definitions are available across the signed-in user's household and plans. Consumption is isolated by log, person, and date, consistent with existing plan-backed logging.
8. Editing or deleting a preset does not change already recorded ingredients or nutrition.
9. Reuse current components and styling exactly. Keep visible copy short; retain useful validation, accessibility labels, and error feedback.

## Exclusions

- No redesign of Log, navigation, date/person selection, nutrition display, or meal editors.
- No automatic daily counts, time-of-day assignments, hydration or caffeine goals, categories, photos, favorites, or scheduling.
- No changes to groceries, recipe selection, planned meal availability, cooking, or Storage.
- No automatic conversion of historical meal ingredients into presets and no deduplication against manually logged meals.
- No logging without a plan, cross-plan consolidation of intake, or migration of old meal nutrition into snapshots.
- No generalized component framework or broad ingredient-editor rewrite.

## Existing Components First

`DESIGN.md` and `app/globals.css` are the visual authority. Reuse the existing page shell and component variants, not merely similar-looking equivalents. Leave all `components/ui/` files unchanged.

| Need | Existing Source | Implementation Rule |
| --- | --- | --- |
| Log shell and toolbar | `components/planner/planner-log-shared-shell.tsx`; toolbar registration in `components/log/log-day-view.tsx` | Add Edit presets through the active Log toolbar integration. Preserve existing filters, Day/All days control, wrapping, and saving status. |
| Date and person controls | `components/log/log-day-person-toolbar-controls.tsx`; `components/log/log-person-select.tsx` | Reuse unchanged, including URL state and member-loading behavior. Do not copy the mock's previous/next date controls. |
| Daily nutrition | `components/log/log-day-header.tsx` | Extend its data, not its presentation. Do not build another Actual intake card. |
| Section heading | `components/recipes/recipe-page/subheader.tsx` | Reuse Subheader for Presets. No extra page title or description. |
| Count control | `components/ui/quantity-stepper.tsx` | Reuse with minimum zero and integer step. Validate typed values outside the primitive. |
| Modal and confirmation | `components/ui/dialog.tsx`; `components/ui/alert-dialog.tsx` | Reuse focus trapping, close controls, overlay, title, and confirmation behavior. No native HTML dialog in production. |
| Dialog layout | `components/groceries/groceries-layout-edit-dialog.tsx` | Follow its bordered header/footer, scrollable body, padding, gaps, width, and mobile action stacking. Omit descriptive prose. |
| Named collection management | `components/groceries/library/groceries-edit-library-panel.tsx` | Follow existing create/edit/delete conventions without importing grocery-specific behavior. |
| Ingredient rows | `components/log/log-ingredients-form.tsx` | Extract the smallest reusable ingredient-row composition. Keep existing search labels, default-unit selection, quantity focus, markup, and responsive styling. |
| Form controls | Existing Form, Input, SearchableSelect, Select, Button, Label, and FormMessage primitives | Use established variants, dimensions, error states, and React Hook Form/Zod patterns. |
| Nutrition formatting | Existing Log macro display and unit-display helpers | Preserve nutrient names, ordering, rounding, and tabular values. |

### Minimal New Compositions

No existing domain component supports this complete interaction. The justified additions are a Log preset manager dialog, a daily preset list, and a small shared ingredient-row composition. Keep the name field and editing state inside the manager unless a separate form component is genuinely needed.

Do not create separate row, empty-state, count-control, heading, modal, or nutrition primitives. Use existing primitives inline where sufficient. Do not add configurable recipe modes to an otherwise unrelated form just to hide its recipe selector.

The shared ingredient extraction must preserve `LogIngredientsForm` behavior and appearance. Do not duplicate its rows in a third editor. Do not change the separate add-to-log form's existing permission to save an empty meal; presets themselves require ingredients.

### Styling Acceptance Rules

- Use existing `type-*` typography utilities, inherited fonts, semantic colors, standard radii, and component defaults. No new CSS variables, font imports, hex colors, control heights, or shadows.
- Preserve `LogActiveDayView`'s existing section spacing and meal/pool/editor grid.
- Adopt the existing list/card surface pattern rather than recreating the mock's panel styling. Use the same insets and gaps as adjacent application surfaces.
- Ingredient rows retain their existing mobile framed layout and desktop single-row layout. Express any equivalent fixed dimensions through existing scale utilities rather than introducing arbitrary pixel values.
- Long preset names and ingredient summaries wrap without displacing or shrinking the stepper. Wrap the row on narrow screens using existing responsive utilities.
- Preserve hover, focus, disabled, pending, error, light-mode, and dark-mode behavior from the primitives.
- When an existing pattern or token cannot support a requirement, identify the gap and ask before introducing a new visual pattern.

## UI And Copy

### Log Toolbar And Daily List

Add one outlined Edit presets action to the active Log toolbar. Keep it available in Day and All days views. The manager edits the library, not the selected day's counts. Do not add the action to Meal Plan or only to a legacy Log topbar path.

In Day view, insert Presets immediately after `LogDayHeader` in `components/log/log-active-day-view.tsx`. Leave the following planned-meal pool, meal slots, and ingredient editor unchanged.

Each active row contains its name, a short factual ingredient-quantity summary, and the existing editable QuantityStepper. No icon tiles, per-row Edit button, instructional paragraph, or repeated nutrition summary. Manage definitions through Edit presets.

The empty state contains only No presets yet and New preset. The latter opens the manager in create mode. An empty library is not an error.

### Manager Dialog

1. Edit presets opens the saved list. Rows show a name, ingredient summary, and existing Edit/Delete controls. New preset starts a blank draft.
2. Create/edit uses the same dialog, not a second full-screen route or nested editor modal.
3. The editor contains Preset name and Ingredients per count, existing ingredient rows, Add ingredient, Cancel, and Save preset.
4. Ingredient choices come from the real visible ingredient catalog with its supported units. Names are free text; ingredient identities remain catalog references, as in the current Log editor.
5. Cancel discards the current draft and returns to the list. A successful save returns to the list and updates available presets without resetting daily counts or changing the selected person/date.
6. Delete uses the existing AlertDialog confirmation pattern. Removing a definition does not remove recorded intake. Keep one short consequence sentence in this destructive confirmation, not on every normal screen.
7. Use the existing close/Escape/focus-return behavior. Closing does not submit a draft. During a mutation, follow the existing pending-action behavior and do not silently lose an unsaved draft on failure.
8. List mode closes with Done. Editor mode uses Cancel and Save preset. Do not display redundant headings or descriptions inside the dialog body.

### Visible Copy Budget

| Context | Copy |
| --- | --- |
| Toolbar / manager title | Edit presets |
| Daily heading | Presets |
| Empty state | No presets yet; New preset |
| Editor title | New preset / Edit preset |
| Fields | Preset name; Ingredients per count |
| Actions | New preset; Edit; Delete; Add ingredient; Cancel; Save preset; Done |
| Historic row | Recorded version |
| Delete confirmation | Delete "{name}"?; Logged entries will stay unchanged. |
| Validation | Enter a preset name.; Add an ingredient.; Enter a positive quantity.; Enter a whole count. |
| Save feedback | Saving...; Couldn't save. Retry. |

Do not include the mock's explanations of ingredient groups, household sharing, snapshots, sample nutrition, or automatic count saving. Accessibility labels remain explicit: Count of {name}, Increase {name}, Decrease {name}, Edit {name}, and Delete {name}.

## Count And History Semantics

Use the approved mock's separate recorded-version behavior, not a single mutable snapshot per preset/day.

1. An active preset has a definition revision. A new person/day shows its current revision with count zero; do not eagerly create consumption rows.
2. First positive count for that revision creates a server-calculated ingredient/nutrition snapshot for that log/person/day/revision.
3. Subsequent corrections multiply that saved one-count snapshot. Do not recompute recorded intake from live ingredient nutrition or conversions.
4. Editing a definition advances its revision. The current revision is available at zero; positive counts for earlier revisions remain separate Recorded version rows.
5. Older or deleted revisions allow reduction of recorded counts, matching the mock. New consumption uses an active current revision. Compose existing outline Buttons and a read-only count for correction-only rows; do not change QuantityStepper's API to invent a new primitive variant.
6. Reducing a historical row to zero removes it from the visible list and totals. Keep its snapshot/version in storage for retry safety. A zero row is not recorded intake.
7. Deleting a definition removes its available zero-count row, but positive recorded versions remain visible for corrections.
8. Renaming counts as a definition edit so old snapshot labels stay accurate. Source ingredient/unit/nutrition edits cannot rewrite existing snapshots.
9. Multiply unrounded one-count macros by count; round only for display. Count preset intake exactly once.

This distinction is essential: three coffees recorded before a preset edit must not become three servings of the edited ingredient group. The newly edited group can still be recorded later on the same day without modifying the earlier three.

## Data Model

Add dedicated models in `prisma/schema.prisma`; do not overload Recipe, LogEntryRecipe, LogIngredient, or the quantity-free grocery IngredientList.

| Model | Fields And Constraints |
| --- | --- |
| LogPreset | ID, owner user ID, name, integer definition revision, created/updated timestamps, nullable deleted timestamp. Index owner plus deleted status. Soft deletion retains historical identity. |
| LogPresetIngredient | Preset ID, ingredient ID, unit ID, positive amount, position. Unique preset/position. Ordered definition rows; no unique ingredient constraint that would silently remove duplicate rows. |
| LogPresetConsumption | ID, log ID, date as database date, family-member ID, preset ID, definition revision, nonnegative integer count, integer write version, validated immutable snapshot JSON. Unique log/date/member/preset/revision; index log/member/date. |

Snapshot JSON includes a schema version, recorded preset name, ordered ingredient/unit labels and source IDs, quantities, resolved grams/conversion factors, and unrounded one-count macros. Validate the payload shape on creation and reading. Create it on the server; never accept client-supplied nutrition as authoritative.

Use existing ownership: User owns the household library, FamilyMember identifies the intake recipient, and Log remains plan-backed. Do not add a separate household or day model just for this feature.

Use existing relational naming and timestamps. Consumption cascades when its log or member is deleted, but deleting a plan/log must never delete the reusable library. Preset definitions are soft-deleted. Protect active definition references against ingredient/unit deletion rather than silently changing their composition; review ingredient deletion actions and return a useful referenced-by-preset error.

Preset IDs, not names, identify groups. Do not introduce case-insensitive name uniqueness, reserved deleted names, restoration, or merge behavior absent a concrete product requirement. Users may reuse names; ingredient summaries distinguish them.

### Validation And Units

Proposed technical bounds: trimmed name 1-100 characters, 1-200 complete ingredient rows, finite positive ingredient amounts, and whole counts from 0 to 999. Define bounds once and share client/server validation; they are safety limits, not a category or serving assumption.

Resolve each ingredient through the existing global-or-owned visibility predicate. Validate the ingredient/unit pair, not merely both IDs independently. Use ingredient-specific `gramsPerUnit`; milk ml and oil ml do not have the same conversion. Never assume ml equals grams or silently omit a row with an invalid conversion.

Keep fractional ingredient amounts supported. Do not apply family-member portion multipliers. Reuse existing macro/unit helpers where their contracts fit; do not broadly refactor unrelated recipe calculations.

## Server Actions And Consistency

Follow server action -> Zod validation -> requireUser -> database transaction -> targeted revalidation. Suggested dedicated modules are `lib/validations/log-preset.ts`, `lib/db/log-presets.ts`, and `actions/log-preset-actions.ts`, with co-located tests.

Operations: list active presets, create, update with expected revision, soft-delete with expected revision, and set absolute daily count with expected consumption version and definition revision. Lists also return the selected person's recorded revisions, including deleted definitions where needed.

Every write verifies owner identity, log ownership through its plan, household-member ownership, preset ownership, visible ingredients, supported units, and a real existing log date for that selected member. Dates use the existing UTC YYYY-MM-DD convention. A count write cannot create phantom dates or bypass the plan's current audience.

Count writes must not call `upsertLogSlot`: it replaces an entire meal entry and can reserve planner meals. Preset writes cannot clear meals, consume planner availability, alter groceries, or apply recipe behavior.

### Race And Failure Handling

- Save absolute counts. Retrying count 3 must not add three more servings.
- Serialize writes per log/person/date/preset/revision and coalesce rapid intermediate changes. Responses update their original context, not whichever day/person is selected later.
- Treat blank numeric input as a temporary draft, not zero. Reject fractional callback values. Preserve QuantityStepper's existing clamping behavior: with min zero and max 999, manually typed out-of-range values emit the nearest bound before the callback. Do not claim an external controller can recover or reject that raw input. Commit typed values on blur rather than while typing; stepper presses update local intake immediately. Server validation still rejects out-of-range payloads from any caller. Preserve existing caret/focus behavior without editing the primitive.
- Keep confirmed and intended counts distinct. On failure, keep the intended count visibly pending/error, with Retry; never present unsaved nutrition as confirmed. Include preset saves in existing page-level saving status without hiding unrelated pending meal saves.
- Use conditional write versions and database uniqueness for stale updates and concurrent first writes. On conflict, refetch authoritative rows and preserve the user's pending intent rather than silently overwriting another tab.
- Resolve one complete definition and its nutrition consistently in the snapshot transaction. A concurrent edit/delete cannot create a mixed-definition snapshot; reject stale revisions.
- Coordinate count insertion with existing Plan version/date lifecycle transactions. A day-removal or date-shrink race must not leave consumption attached to a removed date.

## Log Integration And Lifecycle

1. Load active definitions and recorded consumption in `components/planner/planner-log-combined-page.tsx`. Also cover `components/log/log-page.tsx` wherever it remains a live loading path; confirm callers before making redundant changes.
2. Thread data through `PlannerLogSharedShell` and `LogDayViewController`. Keep manager state independent of meal-editor state; opening or saving a preset must not remount the selected meal editor.
3. Extend `LogDayData` in `lib/log/view-model.ts` with separate preset consumption. Merge into existing days without manufacturing meal cards or dates.
4. Update `lib/log/statistics.ts` so daily totals, period totals, and averages include snapshot macros times positive counts. A positive-count, zero-calorie preset still marks a day as logged. An unused library or only zero counts does not.
5. Feed the existing `LogDayHeader` and `LogPlanSummary`/print rendering from the same aggregation. All days includes read-only consumed preset names/counts per day using existing summary patterns, not daily editable controls or another manager.
6. Appending a day needs no preset initialization; absent consumption means zero.
7. Extend `removeLogDay` and planner date-shrink/member synchronization to detect and clean affected preset consumption transactionally. Existing destructive warnings must account for recorded preset intake across all affected members, not only the visible person.
8. Keep replacing, copying, clearing, dragging, or removing meals independent from preset consumption. Keep current member options, date selection, and plan switching unchanged.

## Delivery Phases

### Phase 1: Shared Ingredient Rows

Extract only the existing Log ingredient-row rendering and necessary unit/focus behavior. Use it in the current form with identical appearance and behavior. Add regression tests before connecting presets. No ingredient rows or recipe behavior should change in this phase.

### Phase 2: Persistence And Domain Tests

Add the additive migration, definition CRUD, snapshot validation/calculation, ownership checks, revisioned consumption, and transactional lifecycle cleanup. Existing records require no backfill. Validate the schema and regenerate Prisma using the project's installed tooling; test with a disposable database, never production data.

### Phase 3: Preset Management

Compose the Log-only dialog and toolbar action using existing primitives and the grocery dialog pattern. Wire real ingredient search and shared rows. Complete create/edit/cancel/delete, pending/error states, focus return, and concise copy before adding direct count mutation.

### Phase 4: Daily Intake And Reporting

Insert the daily preset list, direct count saving, recorded-version correction rows, person/day isolation, and shared totals. Wire all loading paths and reporting. Verify meal operations and lifecycle cleanup with presets present.

### Phase 5: Visual And Behavioral Verification

Compare the integrated feature directly with adjacent Log and grocery editor surfaces on desktop and mobile. Remove remaining mock-derived styling and unnecessary prose. Check light/dark themes, long names, many rows, empty/error/loading states, focus, and no horizontal overflow. Use a bounded visual pass and one confirmation pass after batching material fixes.

Do not add a production preview route, copy the static mock's shell, or wire the mock into navigation. Keep the mock as a reference, not part of the shipped interaction.

## Test Matrix

| Area | Required Cases |
| --- | --- |
| Shared rows | Existing search formatting, pointer/keyboard selection, quantity focus, default/supported units, row add/remove, fractional amounts, and existing meal empty-save behavior remain unchanged. |
| Preset CRUD | Arbitrary names/content, blank names, incomplete rows, unsupported units, escaped text, duplicate names, cancellation, failed save, stale edit, confirmed delete. |
| Authorization | Reject another user's preset, log, member, private ingredient, and invalid log-date/member combination. |
| Counts | Start zero; decrement disabled at zero; typed values commit on blur; null draft is not persisted; fractions rejected; existing UI bounds clamp; raw out-of-range server payloads rejected; retry; rapid changes; stale responses; navigation during save. |
| Nutrition | Real gram/piece/ml conversions, multiple ingredients, rounding after multiplication, no portion scaling, zero-calorie intake, daily/period totals and logged-day denominator. |
| History | Edit/name/unit/nutrition changes preserve snapshots; record two revisions in one day; delete preserves intake; older revisions allow correction only; zero hides old rows. |
| Lifecycle | New day, day deletion, date shrink, audience/member changes, plan/log deletion, concurrent count/day removal, persisted reload, independent plan contexts. |
| Regressions | Meal save/clear/copy/drag, pool reservation, date/person selection, All days/print, mobile inline ingredient editing, and existing grocery/recipe UI unchanged. |
| Accessibility | Dialog title and focus return, keyboard search and stepper, readable errors, status announcements, contextual accessible names, long-name wrapping, mobile touch targets. |

Tests belong beside source. Prefer role/name/value assertions and stable data attributes when necessary; never assert Tailwind class names. Browser page/provider tests belong in `__test-view__/` if introduced, not in the legacy unit-test root.

Extend existing suites in `components/log/log-day-view.test.tsx`, `components/log/log-ingredients-form.test.tsx`, `components/log/log-plan-summary.test.tsx`, `components/planner/planner-log-shared-shell.test.tsx`, `lib/log/view-model.test.ts`, `lib/log/statistics.test.ts`, and the affected DB/action suites. Add manager and preset-domain tests beside new modules.

## Verification Commands

Run focused suites after each relevant phase, then the full existing unit suite:

```bash
pnpm test --run components/log/log-ingredients-form.test.tsx components/log/log-day-view.test.tsx components/log/log-plan-summary.test.tsx components/planner/planner-log-shared-shell.test.tsx lib/log/view-model.test.ts lib/log/statistics.test.ts
pnpm test --run
npm run lint-dev && npm run typecheck
```

Expected: all selected/new tests pass and both mandatory checks exit zero. Run new preset suites explicitly during their implementation phases, not just the named existing suites above.

The current package does not define `test-view` or `test-e2e` commands. Identify and use the actual browser harness before claiming browser coverage; if a repeatable page-level suite needs setup, add the smallest runner/configuration consistent with the testing strategy. Do not cite nonexistent commands as successful. Exercise PostgreSQL uniqueness and transaction races against a disposable test database; mocked DB tests alone do not prove concurrency safety.

Report exact commands, actual outcomes, screenshot evidence, and any unverified checks. A plan or static mock passing lint is not evidence that production presets work.

## Completion Criteria

- Presets work only in Log and remain unrelated to recipes, categories, or groceries.
- Management is one existing-pattern dialog; daily logging is direct count editing starting at zero.
- No base UI primitives, fonts, colors, spacing tokens, or existing meal layout were replaced.
- Ingredient rows are shared with the existing Log editor, not reimplemented with different styling.
- Visible copy matches the short-label approach; only safety/error messages add explanation.
- Reloaded counts, historical snapshots, totals, person/day isolation, and lifecycle cleanup are verified.
- Unit, browser, ownership, and database checks are reported at their actual scope; mandatory lint/typecheck pass.
- Update the feature's production surface brief when implemented. Ask before recording a new durable preset pattern in DESIGN.md; do not rewrite the design system or repair unrelated documentation drift as a side effect.

## Planning Notes

The prototype is already approved for interaction; the user's latest direction supersedes its styling and verbose descriptions. New code must use the application itself as the visual reference. The small domain compositions above are the only expected UI additions, not permission to invent new control families.

`CONVENTIONS.md` is referenced by workspace instructions but is absent from this worktree. Recheck before implementation and follow it if supplied. Existing source and DESIGN.md provide the currently available conventions.
