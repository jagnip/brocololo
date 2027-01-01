# Design system review

Reviewed 29 December 2026 against the current working tree, including its uncommitted changes. This is a source audit, not a rendered accessibility or visual review. No application code was changed during the audit.

## Verdict

| Part | Verdict | Evidence |
| --- | --- | --- |
| One source of truth | Partial | CSS is active; DESIGN frontmatter and the Impeccable sidecar independently repeat selected values. Only 6 of 63 exposed semantic color aliases appear in frontmatter. |
| Components with taste | Partial | 43 UI modules exist, with product examples and a partial component index, but no complete per-component usage/avoidance metadata. |
| Verifiable styles | Partial; probes untested | Typed variants exist. Button, Input and Badge still forward unrestricted className/style; there are no design-system ESLint rules. |
| Validator | Partial | Cursor has a detector hook. No repository-wide design validation script, violation baseline or repository CI workflow was found. |

The app does not need a new visual identity. It needs an accurate entry point, a complete component/pattern catalog, approved usage contracts and checks that prevent new drift without blocking the existing backlog.

## Measurement scope

Counts cover 460 source files under app, components, hooks, lib, src, types and actions. They exclude the runtime token file, tests/specs/stories, generated code and prototype directories. Counts are lexical occurrences rather than rendered instances. Safe-area and calculated-layout expressions are included among arbitrary values; these are not automatically violations.

| Measurement | Occurrences | Files |
| --- | --- | --- |
| Raw hex/rgb/hsl/oklch colors outside token source | 0 | 0 |
| Arbitrary Tailwind values | 304 | 86 |
| Arbitrary CSS properties | 18 | 16 |
| Arbitrary values/properties combined | 322 | 88 |
| Numeric px/rem/em arbitrary matches | 142 | Not separately counted |
| Shade-palette classes | 1 | 1 |
| Black/white color classes | 15 | 8 |
| Declared semantic color classes | 1,123 | 165 |
| dark: overrides | 32 | 13 |

Runtime CSS has 263 custom-property declarations, representing 200 distinct properties across theme aliases, light values and dark overrides. Most dark overrides in component code are inside library primitives: 27 of 32 occurrences.

## Evidence and priorities

1. Documentation and runtime authority disagree. DESIGN.md:4-33 duplicates a subset of app/globals.css. Its heading entry describes type-h1 at 1.875rem, while DESIGN.md:50 prescribes type-h2, implemented at 1.25rem in app/globals.css:116. The six documented color values currently match the light CSS values; the issue is incomplete ownership and role context, not six wrong colors.
2. Navigation guidance is stale. DESIGN.md:73 describes mobile sidebar navigation. The current shell has five bottom tabs, hierarchical back navigation and dedicated history pages. See components/app-tab-bar.tsx:21 and docs/navigation-rebuild-plan.md:277.
3. Component policies are not enforced. Button, Input and Badge are the three most-imported primitive modules in the full audit scope, at 78, 27 and 26 references. All forward className/style. See components/ui/button.tsx:55, input.tsx:22 and badge.tsx:52. eslint.config.mjs has no design-system rules and excludes primitives.
4. Form-label bypasses recur. Numeric fields in components/storage/rolling-meals-actions.tsx:80 and :129 use body-style wrapping labels rather than the prescribed Label/FormLabel. The inputs have accessible names; the conflict is the documented form pattern.
5. Shared selection clearing needs keyboard coverage. components/ui/select.tsx:109 and searchable-select.tsx:208 implement clear controls as non-focusable span buttons. Do not replace them with buttons nested inside trigger buttons. A separately focusable action or clear option is needed.
6. Multiselect icon actions need accessible names. components/ui/multiselect.tsx:493 and :552 have X-only buttons without action labels.
7. Autosave status needs an outcome contract. components/topbar-save-status.tsx:22 derives Saved from saving becoming false. A failed request can also stop saving. Verify each reporting path and add success/error semantics before treating this as the canonical saving API.
8. Mobile viewport and reduced-motion policies need review. app/layout.tsx:30 restricts zoom; motion handling varies across cards, groceries, overlays and smooth scrolling. This audit does not establish device behavior.
9. Governance and current worktree differ. Eighteen UI modules are modified relative to HEAD; fifteen are outside the five named form-typography exception modules. These edits predate this audit. Do not revert or classify touch-target improvements as functionally wrong merely because the documented boundary is stale.
10. CONVENTIONS.md is referenced by AGENTS.md but absent at the repository root. Do not invent its missing rules.

## Pattern catalog

These are observed patterns, not blanket approvals to copy every detail of their implementation.

| Pattern | Reuse point | Current behavior / boundary |
| --- | --- | --- |
| App shell | components/app-sidebar-container.tsx | Fixed shell regions; only content scrolls; mobile primary action above tab bar. |
| Desktop navigation | components/app-sidebar.tsx | Grouped destinations, active item and account footer. |
| Mobile tabs and route ownership | components/app-tab-bar.tsx; lib/navigation/app-tabs.ts | Five tabs, remembered destinations except More, active re-tap returns to root. |
| Page header | components/app-topbar.tsx; components/topbar-config.tsx | Desktop breadcrumbs; left root title or centered pushed-screen mobile title. |
| Secondary navigation | components/mobile-section-links.tsx | Two shortcut cards on mobile; reused by Plan, Groceries and More. |
| View switching | components/view-tabs.tsx | Shared header sub-bar for peer views within one destination. |
| Explicit page action | components/mobile-primary-action-bar.tsx | Header action on desktop, docked primary text action on mobile. |
| Page overflow | components/topbar-overflow-menu.tsx | Desktop dropdown, mobile Drawer. |
| Autosave feedback | components/topbar-save-status.tsx | Reserved icon, spinner then short check; outcome handling needs correction. |
| Fields and validation | components/ui/label.tsx; components/ui/form.tsx | Eyebrow labels, optional marker, associated error text and invalid state. |
| Small settings fields | components/ui/setting-grid-field.tsx | Existing labeled field/toggle/number compositions. |
| Search and choice | components/ui/searchable-select.tsx; select.tsx; segmented-control.tsx | Searchable lists, fixed-option dropdowns and compact exclusive choices. |
| Flat navigation rows | components/planner/plan-history-list.tsx | Bordered card surface, icon/title/chevron and focus ring. |
| Image cards | components/recipes/recipe-card-body.tsx; components/planner/planner-slot-card.tsx | Recipe imagery; planner has fixed-height slots, metadata rail and allocation controls. |
| Person nutrition cards | components/recipes/recipe-page/people-section.tsx | Flat per-person cards; typography/spacing differs from older DESIGN prose. |
| Catalog rows | components/ingredients/ingredient-row.tsx; components/catalog/shopping-items-list.tsx | Shared identity/filter language, distinct domain metadata. Action zones and form behavior differ. |
| Rolling-meal ledger | components/storage/rolling-meals-ledger.tsx | Desktop checkbox selection; mobile contextual header; selected tint and hover-only deeper tint. |
| Plan bulk selection | components/planner/plan-view.tsx; planner-bulk-actions-footer.tsx | Modifier/range selection and bottom toolbar, unlike rolling meals. Needs a deliberate mobile policy. |
| Grocery completion | components/groceries/groceries-persisted-item-row.tsx | Optimistic bought state with rollback; completion is not bulk selection. |
| Log editing | components/log/log-meals-panel.tsx | Selection opens an editor; phone bottom Sheet, inline desktop editing. |
| Confirmation | components/ui/alert-dialog.tsx | Existing confirmation-only primitive. Quantity editing remains a form task. |
| Form overlays | components/ui/dialog.tsx; sheet.tsx; drawer.tsx | Different primitives serve different existing tasks; no unified mobile editor taxonomy yet. |
| Loading | Existing feature skeletons; components/ui/skeleton.tsx | Initial skeletons; update pulses; append spinner where appropriate. |
| Empty states | Existing feature empty components | First-use, no matches, completion and unavailable states differ; preserve their meanings. |

## Reusable component inventory

The documented base-component folder is components/ui. It contains 43 modules, grouped below. Product compositions listed above are additional reuse points, not all candidates for generic component contracts.

- Actions and values: button, checkbox, switch, segmented-control, segmented-filter-button, quantity-stepper.
- Fields: input, textarea, label, form, field, setting-grid-field, textfield, searchfield.
- Choice and menus: select, searchable-select, searchable-select-with-action, multiselect, command, dropdown-menu.
- Dates: calendar-rac, datefield-rac, date-picker-rac.
- Navigation/disclosure: sidebar, breadcrumb, breadcrumbs, breadcrumb-select, navigation-menu, tabs, collapsible.
- Overlays/help: dialog, alert-dialog, popover, sheet, drawer, tooltip.
- Surfaces/status: card, badge, avatar, separator, skeleton, alert, sonner.

There is no shared Table module. Native accessible table markup is therefore not a violation. Button asChild with Link is also valid navigation composition and must not be flagged as misuse.

## Decisions needed before setup

- Source of truth: retain CSS as the runtime source and generate documentation from it, or adopt the setup skill's DESIGN frontmatter source and generated theme. Do not maintain both independently.
- Approve the current shell and already-chosen rolling selection behavior as the baseline. Leave unresolved cross-app patterns visibly marked as proposals.
- Confirm the 43-module primitive scope and which product compositions need contracts. Do not impose arbitrary label lengths or primary-action counts without approval.
- Decide allowable component restyling before enforcing it. Approved Card compositions and Button-as-Link examples need to remain valid.
- Approve enforcement changes and dependency installation separately from the documentation audit. Introduce baselines for existing debt rather than silently suppressing all failures.

## Verification limits

No mutation probes or fresh-agent drift screen were run. The shared worktree contains ongoing changes; a valid probe requires an isolated copy of the complete current state and dependencies, not just HEAD. Enforcement strength is therefore untested rather than proven absent solely from its configuration.

No screenshot pass, contrast matrix, keyboard-clear reproduction, mobile layout check or real-device motion/viewport test was performed. Source findings are not a claim of full runtime conformance.

## Fix next

1. Reconcile DESIGN.md with app/globals.css, the implemented shell and this pattern inventory; confirm token ownership before generating any theme.
2. Add approved component metadata and examples, then enforce the approved restyle rules with an existing-debt baseline.
3. Wire a system-driven validator into supported agent edit hooks and CI, then run isolated policy probes and the same fresh-agent drift task before/after setup.

## Empty states review

Reviewed 31 December 2026 against HEAD `0ac6146`. Scope is every empty collection a user can reach. Slot placeholders, absent values on filled records, and combobox no-result labels are listed separately. The source was not changed. A dev-only prototype rendered every state below as shipped, plus three candidate treatments. It has since been deleted; the Dashed direction was implemented.

| Part | Verdict | Key number |
| --- | --- | --- |
| 1. One source of truth | Partial | `empty-x`/`empty-y` exist but are used by 8 of 27 states; neither token has its own Use line |
| 2. Components with taste | Missing | No EmptyState component; the documented composition is copy-pasted into 4 live files (6 with dead code) |
| 3. Verifiable styles | Missing | Nothing to restrict: no component, no props, any surface passes |
| 4. A validator | Partial | Hook, CI and baseline exist; `design:check --ci` gives 0 findings across 9 treatments, including the one `type-h1` |

Drift test: not run. The fixed drift prompt (notification settings) doesn't exercise empty states. A render test of the prototype was run instead: 27 of 27 specimens render in all 4 views with 0 console errors, and only 10 of 27 current states carry `role="status"`.

### Inventory

27 live empty states use 9 distinct treatments and 4 title styles (`type-h1` ×1, `type-h2` ×4, `type-title`, none).

| State | Source | Kind | Treatment |
| --- | --- | --- | --- |
| Meal plan · no plans | components/planner/plan-current-empty.tsx:21 | First use | Solid shadow-xs card, inline icon, h1 `type-h2` |
| Groceries · no plans | components/planner/plan-current-empty.tsx:21 | Blocked | Same as above, Meal plan copy word for word |
| All plans · none | app/(main)/plan/all/page.tsx:37 | First use | Solid p-6 card, no icon, `type-title` |
| Past grocery lists · none | app/(main)/groceries/past/page.tsx:32 | Blocked | Solid p-6 card, no icon |
| Grocery list · not generated | app/(main)/groceries/[planId]/page.tsx:41 | Blocked | Solid rounded-xl p-8 centered, `type-h1` |
| My recipes · Active / Archived / no matches | components/recipes/grid-empty.tsx:26 | First use, no match | Documented dashed block |
| Catalog · no matches | components/catalog/catalog-list.tsx:63 | No match | Documented dashed block + Clear filters |
| Saved lists · none / no matches | components/groceries/library/saved-lists-manager.tsx:33 | First use, no match | Documented dashed block, no action |
| Rolling meals · none | components/storage/rolling-meals-ledger.tsx:151 | First use | Dashed block without icon circle |
| Grocery list · everything bought | components/groceries/groceries-all-done-state.tsx:4 | Completion | Solid rounded-xl p-8, `type-h2`, "You're all done!" |
| Grocery list · no matches | components/groceries/groceries-persisted-list.tsx:274 | No match | Plain text |
| Saved list · no items | components/groceries/library/saved-list-detail.tsx:99 | First use / no match | Plain text, both meanings in one ternary |
| Log Summary · no entries | components/log/log-day-view.tsx:1682 | No match | Solid p-6 card, "shared date range" copy |
| Plan log · none | components/planner/planner-log-shared-shell.tsx:362 | Blocked | Solid p-6 card, `type-h2` |
| Plan slot · recipe search | components/planner/plan-slot-recipe-picker.tsx:135 | No match | Documented dashed block at page size inside a panel |
| Log · Planned meals (2 states) | components/log/log-pool.tsx:54 | Completion, blocked | Dashed rounded-md p-3 caption |
| Edit groceries · no saved lists | components/groceries/library/groceries-edit-library-panel.tsx:372 | First use | Dashed rounded-lg p-4, `mt-*` spacing |
| Edit groceries · list has no items | components/groceries/library/groceries-edit-library-panel.tsx:504 | First use | Caption text |
| Batch dialog · Storage | components/planner/plan-batch-dialog.tsx:85 | First use | Body text |
| Generate grocery list · no meals | components/planner/grocery-meal-selection-dialog.tsx:91 | Blocked | Body text |
| Usuals · none | components/log/log-presets-dialog.tsx:202 | First use | Body text inside `<ul>` |
| Add to log · no ingredients | components/recipes/recipe-page/add-to-log/add-to-log-form.tsx:291 | First use | Body text |
| Log meal editor · no ingredients | components/log/log-meals-panel.tsx:581 | First use | Caption text, `mb-4` |

Dead (unreachable, delete rather than migrate): components/log/log-current-empty.tsx:6, the `tab=log` branch at components/planner/plan-current-empty.tsx:29, components/storage/storage-list.tsx:66, components/storage/rolling-meals-section.tsx:67 and components/catalog/shopping-items-list.tsx:46.

Out of scope: slot placeholders (planner-slot-card.tsx:254, planner-plan-column-empty.tsx:24, log-slots.tsx:38, log-meals-panel.tsx:296) already share one size-7 circle + Plus anatomy. Absent values (ingredient-note-panel.tsx:46, ingredient-member-adjustments-summary.tsx:150, log-plan-summary.tsx:208/231) stay as muted body text. The 24 combobox no-result labels mix trailing periods: 18 end in a period, 6 don't.

### Findings

- 🔴 bug: components/planner/plan-slot-recipe-picker.tsx:135 calls `<RecipeGridEmpty />` without `hasFilters`. A search with no results reads "No active recipes · Create a recipe to start your collection."
- 🟡 risk: components/planner/plan-current-empty.tsx:28 shows "No plans yet / Create your first plan to start scheduling meals." on /groceries/current. Groceries never says that lists come from a plan.
- 🟡 risk: components/log/log-presets-dialog.tsx:202 renders a `<p>` as a direct child of `<ul>`.
- 🟡 risk: no-match states disagree on the action. Catalog offers Clear filters; Recipes, Saved lists and Grocery list offer nothing.
- 🟡 risk: first-use states disagree on repeating the header action. All plans repeats it with a different label ("Create new plan" vs "Create plan"); Recipes and Saved lists don't repeat it.
- 🔵 nit: app/(main)/groceries/[planId]/page.tsx:42 is the only `type-h1` in the app, and DESIGN.md's typography roles don't include it.
- 🔵 nit: components/catalog/catalog-list.tsx:65 "Nothing matches" is the only no-match title that doesn't name what's missing.
- 🔵 nit: components/recipes/grid-empty.tsx:27 `min-h-[min(320px,50vh)]` is the only arbitrary value in any empty state.

### What Solid looks like here

1. Source of truth: `empty-x`/`empty-y` get their own Use lines, and the section scale gets a named value instead of an ad-hoc `py-8`.
2. Components: one `components/empty-state.tsx` composing `Button`, with `size: "page" | "section" | "inline"`, an icon, a title, a one-sentence description and at most one action. It goes in the DESIGN.md component index with a when-not-to-use line pointing slot placeholders and absent values elsewhere.
3. Styles: the component takes no `className`. `col-span-full` comes from a `grid` prop or the caller's wrapper.
4. Validator: a rule flags `border-dashed` + `py-empty-y` outside `components/empty-state.tsx`, plus any `type-h1`. The existing baseline absorbs current call sites until they migrate.

### Prototype

The prototype rendered all 27 states in stand-ins for their real surroundings (filter bar, section heading, side column, dialog body). Use the picker or keys 1–4 to switch views:

| # | View | Axis | Wins when | Cost |
| --- | --- | --- | --- | --- |
| 1 | Current | As shipped | Baseline | 9 treatments |
| 2 | Dashed | Documented dashed block at three scales | You want the least change: 8 states already use it | Dashed boxes stack up in dialogs and side columns |
| 3 | Open canvas | No container; icon only at page size | Daily-use tool where empties shouldn't shout | Page states float without an edge on large screens |
| 4 | Row | Solid, left-aligned card in the list-row language | Empties sit where rows will appear | Loses the centered "nothing here" read at page size |

All three proposals share copy and anatomy rules: "No {things} yet" for first use, a named cause plus an outline Clear action for no-match, a confirmation plus a review action for completion, and the missing prerequisite plus a link to it for blocked.

**Decision (1 January 2027): Dashed, with grey Lucide icons for every empty state. Implemented. See [empty-states-spec.md](./empty-states-spec.md).**

### Fix next

1. Part 1: add Use lines for `empty-x`/`empty-y` and a section-scale value to DESIGN.md frontmatter, then `npm run design:theme`. Touches DESIGN.md, app/theme.generated.css.
2. Part 2: after a direction is picked, add `components/empty-state.tsx`, list it in the DESIGN.md Components section and docs/design-system-patterns.md (replacing the copy-paste snippet), migrate the 23 inventory rows, delete the 5 dead states and fix the slot-picker bug.
3. Part 4: add the dashed-block and `type-h1` rules to scripts/ds-validate.ts / design-system/policy.ts, then re-baseline with `npm run design:baseline`.
