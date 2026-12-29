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
