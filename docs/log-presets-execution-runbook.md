# Log Presets Execution Runbook

## How To Use This Document

Audience: an implementing coding model. This is an execution guide, not another design exploration. Product requirements and the component-reuse table are in [log-presets-implementation-plan.md](log-presets-implementation-plan.md). Read that document once, then implement one task below at a time.

The user approved the mock interaction, then required exact reuse of application styling/components and less visible copy. Do not redesign, build another mock, ask the user to choose an architecture, or implement a drinks-specific feature.

All interfaces and new filenames below are proposed additions, not existing exports. Search for the named existing symbols before editing; line numbers may drift. Adapt imports to real repository types, but preserve these contracts unless an actual compile/runtime constraint requires a documented adjustment.

### Execution Rules

1. Read AGENTS.md, DESIGN.md, and CONVENTIONS.md if present. Do not invent missing files or ignore newly supplied instructions.
2. Inspect `git status --short`. Preserve all unrelated work, including the two existing HTML mocks and their briefs. Do not commit without a request.
3. Use apply_patch for manual edits. Do not touch `components/ui/`, `app/globals.css`, fonts, navigation destinations, or existing recipe/grocery semantics.
4. Keep only one task active. Read the task's files, implement it, run its tests and mandatory lint/typecheck, and report the result before moving on. Do not repeatedly explore the entire repository.
5. Do not weaken tests or use `any`, unchecked JSON casts, skipped lint rules, or fake nutrition to make a checkpoint pass.
6. A blocked browser/database check is UNVERIFIED, not PASS. Continue independent work, but report the unresolved prerequisite. Never migrate or reset an unidentified database.
7. Keep an execution note listing completed task IDs, changed files, exact commands/results, and the next task. Do not claim a task is complete until its exit checks are met.

## Fixed Product Decisions

| Decision | Implement This |
| --- | --- |
| What a preset is | Any named ingredient group; no category, recipe, serving multiplier, or planned-meal assignment. |
| Where it lives | Only Log. Edit presets in the app-header actions; one dialog for management. |
| Daily placement | After existing LogDayHeader, before the existing pool/meal/editor layout. |
| Default intake | Zero, independent per log/person/date/current definition revision. |
| Recording | Plus/minus save directly. Typed counts commit on blur. No Add to log button. |
| History | Immutable nutrition snapshots. Edited definitions produce a new available revision, not modified historical intake. |
| Deleted/old versions | Positive recorded counts remain visible and can only decrease. Hide these rows at zero. |
| Library ownership | Existing User account; available across its household members/plans. |
| Count bounds | Integers 0-999. QuantityStepper clamps UI bounds; server independently rejects invalid payloads. |
| Definition bounds | Trimmed name 1-100 characters; 1-200 complete ingredient rows; finite positive amounts. Duplicate names allowed. |
| Copy | Use the short label table in the main plan. No explanatory paragraphs on normal screens. |

## Read Map

Read these once at the relevant task, not before every edit:

| Concern | Existing Source |
| --- | --- |
| Ingredient types, row markup, selection/focus | `components/log/log-ingredients-form.tsx`: LogIngredientOption, EditableIngredientRow, ingredient-row map |
| Count API and clamping | `components/ui/quantity-stepper.tsx`: QuantityStepper |
| Dialog structure | `components/groceries/groceries-layout-edit-dialog.tsx`: DialogContent/Header/Footer |
| Log state and toolbar registration | `components/log/log-day-view.tsx`: LogDayViewController, LogToolbarControls, localDays, onSaveStatusChange |
| Active layout | `components/log/log-active-day-view.tsx`: LogActiveDayView |
| Real app-header actions | `components/planner/plan-detail-topbar-config.tsx`: PlanDetailTopbarConfig |
| Header state | `components/planner/plan-topbar-state-context.tsx`: PlanTopbarState |
| Shell integration | `components/planner/planner-log-shared-shell.tsx`: PlannerLogSharedShell |
| Server loader | `components/planner/planner-log-combined-page.tsx`: logData construction |
| Actions and auth | `actions/log-actions.ts`; `lib/auth/session.ts` |
| Day deletion | `lib/db/logs.ts`: removeLogDay, appendNextLogDay |
| Planner date sync | `lib/db/planner.ts`: updatePlan, removedDateKeys, forceDestructiveSync |
| Macro types and summaries | `lib/log/statistics.ts`: LogMacroTotals, getLogDayStatistics, getLogPeriodStatistics |
| Ingredient visibility/deletion | `lib/db/ingredient-visibility.ts`; `lib/db/ingredients.ts`; `actions/ingredient-actions.ts` |
| Test projects | `vitest.config.ts`: unit = Node, component = jsdom |
| Migration safety | `prisma.config.ts`: DATABASE_URL; `prisma/schema.prisma` |

## Contracts To Implement

### Shared Ingredient Rows

Create `components/log/log-ingredient-rows.tsx`. Move the existing Log ingredient types here, retaining type re-exports from `log-ingredients-form.tsx` so existing imports remain valid during the extraction. Keep the re-exports rather than churning unrelated callers.

Proposed controlled props:

```ts
type LogIngredientEditorRow = EditableIngredientRow & { key: string };

type LogIngredientRowsProps = {
  rows: LogIngredientEditorRow[];
  ingredientOptions: LogIngredientOption[];
  disabled?: boolean;
  onChange: (rows: LogIngredientEditorRow[]) => void;
};
```

The shared component renders ingredient rows only. It owns search-label preparation, default-unit resolution, amount-input refs/focus, row value changes, and row removal. The parent owns row IDs, initial/reset state, Add ingredient, form validation, nutrition preview, and Save/Cancel. Preserve stable keys while editing. Use existing row styling exactly, not the static mock's selects and inputs.

### Preset Transport Types

Create `lib/log/presets.ts` for browser-safe types, snapshot schema/calculation, and pure display-row merging. It must not import Prisma, auth, DB modules, or React components. Use ingredient input types from validation, not client component imports in server code.

Use the existing Log macro field names: `calories`, `proteins`, `fats`, `carbs`. Import `LogMacroTotals` as a type from statistics; do not create another macro naming convention.

```ts
type LogPresetDefinition = {
  id: string;
  name: string;
  revision: number;
  ingredients: Array<{
    ingredientId: string;
    unitId: string;
    amount: number;
  }>;
};

type LogPresetSnapshot = {
  schemaVersion: 1;
  name: string;
  ingredients: Array<{
    ingredientId: string;
    ingredientName: string;
    unitId: string;
    unitName: string;
    unitNamePlural: string | null;
    amount: number;
    gramsPerUnit: number;
    grams: number;
  }>;
  macros: LogMacroTotals;
};

type LogPresetConsumptionData = {
  id: string;
  dateKey: string;
  presetId: string;
  presetRevision: number;
  count: number;
  version: number;
  snapshot: LogPresetSnapshot;
};
```

Snapshot macros are unrounded one-count totals. Snapshot labels/conversions are self-contained; historical rendering must never require a still-existing ingredient, unit, or active definition. Validate finite/nonnegative macros and positive finite amounts/conversions. Reject malformed stored snapshots with a controlled error; never silently render them as zero nutrition.

### Mutation Inputs And Results

Create `lib/validations/log-preset.ts`. Export shared bounds, schemas, and inferred types. Names below are proposed:

| Operation | Input |
| --- | --- |
| createLogPresetAction | `{ name, ingredients }` |
| updateLogPresetAction | `{ presetId, expectedRevision, name, ingredients }` |
| deleteLogPresetAction | `{ presetId, expectedRevision }` |
| setLogPresetCountAction | `{ logId, familyMemberId, dateKey, presetId, presetRevision, count, expectedVersion }` |

`expectedVersion` is null for no consumption row and a positive integer for an existing row. Definition revisions and persisted consumption versions start at 1. A date regex is insufficient: verify that parsing midnight UTC round-trips to the same YYYY-MM-DD.

Reuse existing positive ingredient-row validation where safe, but add preset-only minimum one row and finite checks. Do not change ordinary meal validation to require ingredients.

Server actions live in `actions/log-preset-actions.ts`; DB functions live in `lib/db/log-presets.ts`. Return discriminated results following the existing `type` convention:

```ts
type PresetActionResult<T> =
  | { type: "success"; data: T }
  | {
      type: "error";
      code: "VALIDATION" | "NOT_FOUND" | "CONFLICT" | "SAVE_FAILED";
      message: string;
    };
```

Create/update success returns the canonical definition. Delete success returns the deleted preset ID. Count success returns canonical consumption or null for a no-row zero no-op. Do not fabricate snapshot data for a zero count that has never been recorded.

Auth always comes from requireUser, never from input. Validation errors return short messages. Do not leak another account's existence via distinct ownership error messages.

### Required DB Layout

Implement these fields using the repository's camelCase-to-snake_case mapping convention:

| Table/Model | Required Fields And Relations |
| --- | --- |
| LogPreset | `id`, `userId`, `name`, `revision Int @default(1)`, `createdAt`, `updatedAt`, `deletedAt?`; User cascade; owner/deletedAt index. |
| LogPresetIngredient | `id`, `presetId`, `ingredientId`, `unitId`, `amount Float`, `position Int`; preset cascade; ingredient/unit Restrict; unique presetId/position; indexes for ingredientId/unitId. |
| LogPresetConsumption | `id`, `logId`, `familyMemberId`, `date DateTime @db.Date`, `presetId`, `presetRevision Int`, `count Int`, `version Int @default(1)`, `snapshot Json`; Log/member cascade; preset Restrict; unique logId/date/familyMemberId/presetId/presetRevision; log/member/date index. |

Add inverse relations on User, Log, FamilyMember, Ingredient, and Unit. Use new mapped table names `log_presets`, `log_preset_ingredients`, and `log_preset_consumptions`. No Recipe relation. Do not modify existing relation delete rules.

Definition rows hold only the current revision; update replaces those rows transactionally. Historical revisions exist only in consumption snapshots. No separate revision table is needed.

Soft-delete increments revision and deletes the definition's ingredient rows in the same transaction. This releases ingredient/unit restrictions for an inactive preset while retaining consumed snapshots and identity. Never physically delete a preset as part of normal UI deletion. Do not implement restore.

### Count Transaction Algorithm

Implement this algorithm in one database transaction. Mirror existing conditional version claims; no existing shared Plan-version helper is available to import.

1. Find the owned log through `plan.userId`, the owned member, and the requested member/date LogEntry. Absence is NOT_FOUND; do not create dates.
2. Read the Plan version and conditionally increment it using `updateMany` with ID/owner/version. A failed claim is CONFLICT. Recheck member/date after acquiring this claim, and require a current `planAudienceMember` row for this plan/member. Return NOT_FOUND if absent. An owned member with retained LogEntry rows can still be outside the current audience; retained entries alone are not authorization. This coordinates with existing day removal/updatePlan writes; do not require a new client-supplied Plan version.
3. Lock/claim the owned preset revision for a consistent read before inspecting consumption. A conditional no-change update on the observed revision can hold its row lock; use Prisma's transaction API, not an unsafe unscoped raw SQL string. Definition CRUD must claim this same preset row before replacing its ingredients. Lock order is Plan, then preset, then consumption.
4. Read consumption by its unique context/revision key. If it already has the requested count, return it unchanged: this handles a retried success safely, including after a definition edit. Do not regenerate its snapshot.
5. For an existing row with a different count, require expectedVersion to equal its version. For an absent row, require expectedVersion null. Otherwise roll back with CONFLICT.
6. If the requested revision is no longer active/current, allow only a strictly lower count on an existing row. A missing old row, old-row increase, or deleted-preset increase is CONFLICT.
7. For current active revision with no row and count zero, return null without creating a snapshot. For its first positive count, load complete visible ingredient data and supported conversions consistently; create snapshot plus consumption at version 1.
8. For an existing row, update count with an ID/version conditional claim and increment write version. Retain the snapshot even at zero. Never overwrite snapshot/name/macros when changing counts.
9. Return canonical transport data. Failed claims, invalid conversions, missing visibility, and uniqueness conflicts roll back the whole mutation.

Use a consistent transaction isolation level, such as RepeatableRead plus these row claims, to avoid mixed catalog reads. Map serialization/unique/version conflicts to CONFLICT. Do not automatically replay a stale intended count against a newer version without user action. Add real-PostgreSQL tests for the lock/race assumptions.

Definition create validates ownership/visibility and complete units. Definition update claims expectedRevision, increments revision, replaces rows, and returns the new definition. No-op editing with identical normalized name/ordered rows should return the existing definition without creating a new revision.

## Ordered Work Items

### T0: Baseline And Safety

Read package.json, vitest.config.ts, prisma.config.ts, the main plan, and current git status. Locate active Log route and confirm `PlannerLogCombinedPage` renders `PlannerLogSharedShell`.

Run the relevant existing component/unit suites from the main plan and `npm run lint-dev && npm run typecheck`. Record pre-existing failures; never attribute them to new work without evidence. Determine whether a disposable PostgreSQL database and authenticated browser harness are available without printing secrets.

Exit: know the baseline, the real active route, and which verification prerequisites are available. No application changes yet.

### T1: Extract Existing Ingredient Rows

Files: add `components/log/log-ingredient-rows.tsx` and its co-located test; update `components/log/log-ingredients-form.tsx` and its tests.

Move row controls and necessary selection/focus logic using the shared props contract. Preserve the original form's recipe selector, nutrition badges, dirty detection, initialRows reset, add/save buttons, and empty-meal save semantics. Render the shared rows in exactly the original position. Do not wrap them in an additional Card or introduce another spacing layer.

Test ingredient selection by mouse/keyboard focuses that row's amount; correct default units; clearing selection; removing the right row; stable keys across typing; existing save payload. Include long ingredient labels and existing responsive markup in a visual comparison, not class-name assertions.

Exit: current Log editor tests and new shared-row tests pass; no visible change to existing Log. Mandatory lint/typecheck pass.

### T2: Validation And Snapshot Math

Files: add `lib/validations/log-preset.ts`, `lib/log/presets.ts`, and co-located tests.

Implement the contracts above. Snapshot calculation receives resolved catalog rows supplied by DB code. Throw on a missing ingredient/conversion; don't copy the existing editor's skip-invalid-row behavior. Use `grams = amount * gramsPerUnit`, then per-100g macro multiplication, without rounding.

Use fixed fixtures, not catalog assumptions: coffee 5g with 200 kcal/100g and milk 20g with 50 kcal/100g equals 20 kcal per count; count 3 equals 60 kcal. A milk fixture 20ml at 1.03g/ml and 50 kcal/100g equals 10.3 kcal. Test proteins/fats/carbs likewise, duplicate ingredient rows, fractions, zero-calorie ingredients, NaN/Infinity, invalid dates, and snapshot parsing.

Exit: pure unit tests pass without a database or browser; no new DB imports in browser-safe modules. Mandatory checks pass.

### T3: Additive Schema And Migration

Files: `prisma/schema.prisma`, one new migration under `prisma/migrations/`, and generator-managed output only if tracked by repository policy.

Implement Required DB Layout and inverse relations. Before migration creation/application, verify DATABASE_URL targets a disposable/local database. Never use migrate reset, db push, seed, or an arbitrary shell-provided production URL. Use the installed Prisma CLI, not a newly downloaded version.

On a verified disposable DB, use `pnpm exec prisma validate`, `pnpm exec prisma migrate dev --name add_log_presets --create-only`, inspect the generated SQL, then `pnpm exec prisma migrate dev` and `pnpm exec prisma generate`. Inspect generated SQL for only additive preset tables/indexes/relations. If migration prerequisites are unavailable, stop DB-dependent execution and record the blocker rather than inventing a successful migration.

Exit: Prisma validates; generated client compiles; existing data unaffected; snapshot storage and unique composite key work in the test DB. Mandatory checks pass.

### T4: Definition Database Operations

Files: add `lib/db/log-presets.ts` and its test; extend ingredient deletion handling in `actions/ingredient-actions.ts` only as needed.

Implement list/create/update/delete using validated inputs and owner scoping. Return definitions ordered by name then ID, ingredients by position. Reject private foreign ingredients and unsupported units. Claim the preset row before replacing/deleting rows. Allow duplicate names. Editing without actual changes is a no-op.

Active definitions restrict ingredient/unit deletion. Add an explicit owned-preset usage check for the ingredient-delete action so it reports a short preset-reference error instead of only an opaque FK failure. Keep the existing recipe-only `IngredientDeleteUsage` contract unchanged; do not disguise a preset as a recipe. Keep P2003 handling for a concurrent reference insertion. Soft-deleted preset rows no longer block ingredient deletion.

Exit: CRUD, stale edits, user isolation, duplicate names, atomic row replacement, and ingredient deletion tests pass. Mandatory checks pass.

### T5: Consumption Database Operations

Files: extend `lib/db/log-presets.ts` and its tests.

Implement selected-member read and absolute-count mutation using Count Transaction Algorithm. Read includes positive historical rows and current-revision zero rows retained for version/retry tracking; daily rendering decides which rows are visible. JSON must be parsed through its schema at the DB boundary.

Tests: first positive count; zero no-row no-op; repeat same count; stale version; old/deleted revision decrement versus increase; two revisions same day; unchanged snapshot after catalog edit/deletion; wrong owner/member/day; former audience member with retained LogEntry rows; unsupported conversions; simultaneous first writes; count racing with definition edit or audience removal. Use real PostgreSQL for constraint/transaction proof, separate from mocked unit tests.

Exit: persisted reads/updates match the fixed contracts and conflicts never partially write. Mandatory checks pass.

### T6: Day Lifecycle And Server Actions

Files: `lib/db/logs.ts`, `lib/db/planner.ts`, affected action/UI warning contracts, and new `actions/log-preset-actions.ts` with co-located tests.

Extend removeLogDay's impact payload with a separately named preset-consumption impact count; do not add presets to a meal count. Check all members' positive consumption. Delete all consumption for removed log dates, including zero rows, inside the existing claimed transaction.

In updatePlan, extend destructive-sync detection and cleanup only for removedDateKeys. Do not delete presets when all planSlot rows are rebuilt on retained dates. Inspect audience synchronization and remove consumption only when its member/date is actually removed from the log, not when a meal is swapped. Preserve existing member-deletion cascade and plan/log deletion cascades.

Update existing affected warning renderers/types. The standalone Log controller currently opens its removal confirmation with zero impact and then sends force:true; query the non-forced action first so preset-only intake gets a real warning, and only force after explicit confirmation. Do not enable day-management actions on the shared Log shell, where they are intentionally disabled.

Server actions validate inputs, requireUser, call DB functions, map known errors, and return canonical data. Count writes invalidate `ROUTES.logView(logId)` and `/log/plan/[planId]` page. Definition changes invalidate the plan-backed Log page pattern because the library spans plans. Do not invalidate recipe/grocery destinations. Match existing action logging without logging snapshot contents or secrets.

Exit: removing dates cannot strand consumption; preset-only impact warnings work; all action auth/error tests pass. Mandatory checks pass.

### T7: Loaders, Day Data, And Totals

Files: `components/planner/planner-log-combined-page.tsx`, `components/planner/planner-log-shared-shell.tsx`, `lib/log/view-model.ts`, `lib/log/statistics.ts`, and related tests.

Add required `presetConsumptions: LogPresetConsumptionData[]` to LogDayData. Update every existing buildLogDays result and typed test fixture with an empty array; do not add a compatibility optional property or permanent fallback for a new internal field. Merge consumption into existing date keys, never new phantom days.

Load active definitions plus selected-member consumption only for the Log destination. Add `presets` to logData and thread through the shell/controller. Keep the existing selected person and plan audience logic. Search for live LogPage callers; if none exist, don't extend a dead loader. If live, give it the same new data contract.

Update getLogDayStatistics: existing meal totals plus positive consumption count times snapshot.macros. hasEntries is existing meal presence OR positive preset count. getLogPeriodStatistics and LogDayHeader must use these totals, not duplicate calculations. Preserve existing meal rounding semantics; presets round only after multiplying their snapshot values.

Exit: preset-only days, zero-calorie positive counts, empty days, mixed totals, period averages, and person isolation tests pass. All affected callers typecheck.

### T8: Preset Management Dialog

Files: add `components/log/log-presets-dialog.tsx` and its test. Do not add a separate form/row component unless the shared composition is insufficient.

Use controlled `open`, `onOpenChange`, `presets`, `ingredientOptions`, and a success callback that supplies the updated definition or deleted ID. Dialog state is list, create, or edit; it owns its draft and pending/error state. Keep the manager mounted in LogDayViewController, independent of the selected meal editor. For New preset from the empty state, support opening directly in create mode.

Compose existing Dialog primitives and grocery-dialog layout. Reuse exact header/footer padding, scroll behavior, button variants, and mobile stacking. Use shared ingredient rows and existing form validation patterns. No recipe selector or daily-default field. Omit DialogDescription on ordinary screens and explicitly omit its aria-describedby association as the primitive permits. Destructive AlertDialog gets the one short consequence message from the main plan.

On mutation error retain the draft and focusable validation feedback. Cancel returns to list; close/Escape discards without saving and restores focus. Do not lose meal-editor draft state. On successful definition edit/delete, retain any already-loaded consumption snapshots and reclassify their visible rows against the updated library.

Exit: CRUD with mocked action results, cancellation, validation, focus return, pending states, and no recipe field pass in component tests. Mandatory checks pass.

### T9: Actual App-Header Action

Files: `components/log/log-day-view.tsx`, `components/planner/plan-topbar-state-context.tsx`, `components/planner/planner-log-shared-shell.tsx`, `components/planner/plan-detail-topbar-config.tsx`, and their tests.

Existing facts: LogToolbarControls only has viewSwitcher and filters; PlanTopbarState has no preset callback; the shell's state-registration effect returns early for Log; PlanDetailTopbarConfig explicitly renders no Log actions. Changing only the inner toolbar or legacy LogTopbarConfig will not create the approved top-right action.

1. Add `onEditPresets: () => void` to LogToolbarControls. Controller owns dialog open state and registers a stable opener with its existing controls. Keep viewSwitcher/filters unchanged.
2. Add optional `onEditPresets` to PlanTopbarState.
3. Extend the shell's existing registration effect with a Log branch that replaces topbar state with only the registered preset callback and cleanup. Preserve the existing Plan branch completely. setState replaces rather than merges; do not leave stale plan callbacks on Log.
4. In PlanDetailTopbarConfig's Log branch, emit one existing outline/default TopbarActionConfig: ID edit-presets, label Edit presets, onClick from state. Hide or disable until a callback is registered. Keep Log overflow undefined and Plan actions unchanged.
5. For a genuinely live standalone controller without toolbar registration, render its existing-pattern local Edit presets fallback, not a second app-header provider. Ensure only one trigger is visible per rendering path.

Use the existing callback/ref conventions; avoid creating a render-effect-registration loop or new memoization patterns solely to mask one. Keep the dialog trigger available in All days. If the controller has no available log day and unregisters its controls, do not fabricate a new logging surface.

Exit: one action appears in Log Day/All days, opens the real dialog, never appears in Meal Plan, and unmount cleans up the callback. Existing toolbar tests pass.

### T10: Daily Preset List And Count Saving

Files: add `components/log/log-presets-list.tsx` and its test; update `components/log/log-day-view.tsx` and `components/log/log-active-day-view.tsx`.

Derive visible rows with one pure helper in presets.ts: active definitions in library order paired with matching current-revision consumption, default count zero; append positive historical/deleted revision rows using snapshot labels. Use preset ID/revision as row identity, never name or array index. Do not duplicate a current-revision consumption as a historic row.

Use Subheader and existing list/card surface pattern. Current rows use QuantityStepper with min 0, max 999, step 1, contextual labels, and aria-invalid/message linkage. Historical rows use existing outline decrease Button plus read-only count and Recorded version; no increase or editable input.

Do not edit QuantityStepper to obtain a new event API. Its callback does not identify typed versus stepped changes. Put capture handlers on the list row: onChangeCapture from the numeric input marks that callback as a typed draft; callbacks without that marker are stepper changes. Consume/reset the marker per event. onBlurCapture of that input commits a valid typed draft. Click/keyboard activation of plus/minus saves immediately. Test blur-before-button-click ordering; an extra identical absolute-count request must not duplicate intake. Do not use text labels or DOM-child positions to identify the buttons.

Keep number|null local input state so clearing the field is possible. Fractional input shows validation and is never queued; blur of blank/invalid input restores the last intended valid count. Existing primitive clamping remains unchanged. Local valid count changes update displayed totals optimistically, with existing saving/error status so they are not represented as confirmed while unsaved.

Controller queue identity is logId/memberId/dateKey/presetId/revision. Each record tracks confirmed row, intended count, the exact immutable in-flight/failed payload (including sent count and expectedVersion), and error. At most one request per identity is in flight. Coalesce intermediate desired values separately from that payload; send the newest with the returned version after success. Route responses by their captured identity, never current selection. Do not broadly reset localDays during a preset response or remount meal forms.

On SAVE_FAILED, keep the latest intended value visible but Retry the exact failed payload, not the newer intended value. Same-count server replay then recovers a committed write whose response was lost. After receiving its canonical row/version, queue any newer intended count normally. Required test: count 1 with expectedVersion null commits but loses its response while count 2 is queued; Retry sends count 1/null, receives version 1, then sends count 2/version 1. On CONFLICT, refetch that context and library, stop auto-saving the conflicting value, and require explicit retry against the latest state. Discard a stale increase if its revision is now historical; it must not become a new-version count automatically.

Keep queues in the controller across day changes. On member/plan component unmount, requests already sent may finish on the server, but callbacks cannot mutate a newly mounted context. Warn/block navigation through the existing app mechanism if available when a newer desired value has not been sent; if no mechanism exists, record this gap instead of claiming unsent edits survive unmount. Do not invent a global persistence queue.

Combine `isPresetSaving` with existing isLogActionPending in onSaveStatusChange. Do not replace the existing meal-saving signal. Reconcile server refresh data by consumption version while preserving pending newer intended values; the current `[days] -> setLocalDays(days)` reset needs explicit handling for this case.

Exit: direct counts, rapid clicks, typing/blur, blank/fractional drafts, retry/conflict, old versions, definition edits, day switches, pending refreshes, and meal-draft preservation pass component tests. Mandatory checks pass.

### T11: Summary And Print

Files: `components/log/log-plan-summary.tsx`, any existing print renderer it uses, and related tests.

Add positive recorded preset names/counts to each day's existing read-only summary. Use the same snapshot data as totals; no controls, new pages, or duplicate nutrition cards. Current unused definitions and zero rows do not appear. Verify that preset-only days are not hidden by a meal-only empty-state check.

Exit: Day, All days, and print agree on totals and snapshot names; meal-only output remains unchanged.

### T12: Integration And Visual Acceptance

Use the real application with an authenticated test account and disposable data. Do not substitute the old static HTML mock for integrated browser evidence. If unavailable, label integrated browser behavior UNVERIFIED.

Exercise: create an arbitrarily named group; log count 3; reload; change member/day; edit its ingredients and record the new revision the same day; decrement the old revision; delete the definition; confirm old intake remains; save/clear/copy a meal; inspect All days/print; delete a date with preset-only intake. Include failed-save and rapid-click tests through controlled network/action failures.

Inspect desktop and narrow mobile in light/dark themes. Compare actual dialog/control spacing, fonts, borders, and responsive ingredient rows against existing Log/grocery surfaces. No new palette/fonts/typography utilities. Inspect long names, 20 ingredient rows, dialog scrolling, focus return, touch controls, and no horizontal overflow. Use one batched visual pass and one confirmation pass after material fixes.

Current package.json has no test-view/test-e2e script. Before adding a page-level Playwright test, explicitly configure a minimal dedicated runner that does not get collected by the broad Vitest unit include. If no runner is added, keep browser verification scripts outside the unit include and report the exact command used; do not claim persistent page-test coverage from a one-off script. Do not add a broad testing-framework migration.

Run full unit/component suite and mandatory checks. Validate the new migration against a disposable PostgreSQL instance and capture concurrency test evidence. Update the production surface brief; do not alter DESIGN.md without user approval for the durable pattern.

Exit: all required checks passed or clearly listed as blocked/unverified. No unrelated files changed, no component primitives edited, no mock CSS copied into production, and no commits created without request.

## Verification Commands And Checkpoints

After each code task, run its listed co-located tests using `pnpm test --run <paths>`, followed by:

```bash
npm run lint-dev && npm run typecheck
```

For newly named files above, use their matching `.test.ts` or `.test.tsx` paths when created. Expected result is passing selected tests and exit zero for both mandatory checks. Do not run a nonexistent test path and count zero collected tests as success.

At completion:

```bash
pnpm test --run
npm run lint-dev && npm run typecheck
git diff --check
git status --short
```

Commands above are instructions for implementation, not results from this planning session. Use the actual configured command for DB and browser tests and record it separately. Never silently skip those checks because the ordinary DB unit suite uses mocked Prisma.

## Known Traps

- `LogMacroTotals` uses proteins/fats, not protein/fat.
- LogIngredient macros are computed from live catalog data; that is not sufficient for preset history.
- `step={1}` does not reject manually typed fractions. Min/max are clamped before the callback.
- `upsertLogSlot` replaces meal contents and has planner semantics. Never use it for counts.
- A current preset and its recorded older revision can both appear the same day. They must not share a UI key or DB unique key.
- Existing date removal is all-member scoped, not selected-member scoped.
- updatePlan rebuilds every PlanSlot. Cleanup on slot deletion would erase valid preset intake on retained dates.
- A zero-calorie positive count is still logged intake; checking calories > 0 is wrong.
- App-header callbacks and inner toolbar nodes are not the same registration path.
- PlanTopbarState.setState replaces, not merges; stale callbacks can leak into another destination.
- Server refresh currently replaces local days. Blind refresh during queued edits can drop newer intended values.
- Old snapshots cannot require live ingredient/unit joins to display correctly.
- Active preset ingredient references need readable deletion errors; snapshot-only references do not block deletion.
- A static mock's successful browser checks do not verify production integration.

## Handoff Prompt

Use this when starting an implementation session:

```text
Implement Log presets from docs/log-presets-implementation-plan.md and
docs/log-presets-execution-runbook.md. These are the approved specification;
do not redesign or create another mock. Reuse existing UI primitives and exact
application styling. Presets are arbitrary named ingredient groups, not recipes.
Work in T0-T12 order, one task at a time. Inspect current code before each task,
preserve unrelated changes, and use apply_patch for manual edits. After each
code task run focused tests plus npm run lint-dev && npm run typecheck.
Record completed task IDs, actual commands/results, blockers, and next task.
Never migrate an unidentified database or claim unrun tests passed. Do not commit.
Start by reading the two documents and git status, then execute T0.
```
