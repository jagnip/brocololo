# Product Pattern Catalog

This catalog records existing reuse points and already-approved rules, not new component APIs. Compose the immutable UI primitives through these product components. It does not certify every legacy class or interaction in a linked file. Token authority remains `DESIGN.md`; primitive contracts are in [Component Contracts](./design-system-components.md).

`Documented` means an existing rule or composition can be reused. `Unresolved` means the stated ambiguity is not enforced. Do not generalize a source-specific exception into a cross-app restyle permission, introduce numeric limits, or replace a complete product pattern with a near-duplicate primitive wrapper.

## Shell And Navigation

| Pattern | Reuse / Source Evidence | Existing Boundary | Status |
| --- | --- | --- | --- |
| App shell | `components/app-sidebar-container.tsx` | SidebarProvider, desktop AppSidebar, AppTopbar, content scrollport, MobilePrimaryActionBar and AppTabBar. Viewport-locked shell, content scrolls below chrome. | Documented current implementation. |
| Desktop navigation | `components/app-sidebar.tsx`, `components/sidebar-user-menu.tsx` | Expanded/icon modes, grouped destinations, one active item and account footer. Link composition is valid. | Documented. |
| Mobile destinations | `components/app-tab-bar.tsx`, `lib/navigation/app-tabs.ts` | Existing five-tab shell and route ownership. Reuse its remembered destination/root behavior rather than adding competing navigation. | Documented current implementation; older sidebar-only prose is not a reason to rebuild this shell. |
| Topbar configuration | `components/app-topbar.tsx`, `components/topbar-config.tsx`, `components/context/topbar-context.tsx` | Existing desktop breadcrumbs and mobile root/pushed-screen titles. Configure the header, do not duplicate page titles and descriptions in content. | Documented. |
| Secondary mobile links | `components/mobile-section-links.tsx` | Existing Plan/Groceries/More shortcut composition. Preserve destination hierarchy and responsive behavior. | Documented current reuse point, not a new mandatory card count. |
| Peer views | `components/view-tabs.tsx` | Header sub-navigation using TabsList's `line` API; URL-driven views deliberately have no in-page panel target. Use for existing Day/Summary, Active/Archived and Catalog peer views. | Documented composition; its exact descendant restyle allowance is unresolved, not a general Tabs permission. |
| Explicit primary action | `components/mobile-primary-action-bar.tsx`, `components/context/topbar-context.tsx` | Existing page action docks above mobile tabs and stays in shell flow. Secondary actions stay in the header. `Button asChild` with Link is valid. | Documented. No new max-primary-actions rule. |
| Page overflow | `components/topbar-overflow-menu.tsx` | Desktop DropdownMenu, mobile Drawer; preserve destructive grouping and run deferred modal-opening actions after drawer closure. | Documented product composition, not a universal overlay taxonomy. |
| Task panel | `components/task-panel.tsx` | Bottom Drawer on phones, right Sheet on desktop, with a title-row close action, scrollable body and optional action footer. Page overflow remains a menu. | Documented composition; Log migration and phone keyboard verification remain future work. |
| Plan switcher | `components/planner/plan-switcher-select.tsx`, `components/ui/breadcrumb-select.tsx` | Reuse breadcrumb/in-page switching with navigation kind and current ID; existing newest-plan rule belongs to the product, not a generic Select limit. | Documented. |

Meal Plan and Log remain peer destinations: planning owns household scheduling, deletion and grocery generation; Log owns actual intake by person/day. Matching planned meals are suggestions, not recorded intake. Do not duplicate their navigation as Manage/Track tabs.

## Forms And Choice

| Pattern | Reuse / Source Evidence | Existing Boundary | Status |
| --- | --- | --- | --- |
| Validated fields | `components/catalog/shopping-item-form.tsx`, `components/ui/form.tsx`, `components/ui/label.tsx` | FormField/FormItem/FormLabel/FormControl/FormMessage preserve association and errors; optional is a prop, not label text. FormLabel handles destructive error state. | Documented. |
| Field typography | `components/ui/label.tsx`, `components/ui/field.tsx` | Shared eyebrow labels, caption descriptions, foreground typed values/person names/units; example-only placeholders. Do not restyle labels locally. | Documented. |
| Checkbox rows | `components/ui/setting-grid-field.tsx` | Native label wraps Checkbox and body text; selection changes color without changing weight. Do not replace native wrapping labels with eyebrow Label. | Documented, explicitly valid native markup. |
| Compact settings | `components/recipes/form/ingredient-portions-header.tsx`, `components/ui/setting-grid-field.tsx` | Wrapping settings rows, labeled controls, portion stepper and existing suffix typography. Domain min/max values are not design-system limits. | Documented. |
| Search/filter input | `components/search.tsx` | SearchField, FieldGroup and clear affordance with existing URL/debounce/pending behavior. Reuse the wrapper rather than reconstructing it. | Documented composition; this is not keyboard/accessibility certification. |
| Searchable choice | `components/ui/searchable-select.tsx`, `components/catalog/shopping-item-form.tsx` | Single selection, search/empty labels, optional creation, custom label/icon and linked selected item APIs. | Documented API; inline-clear keyboard behavior remains unresolved, not enforced as a new interaction. |
| Selector with edit action | `components/groceries/groceries-edit-quick-add-section.tsx`, `components/ui/searchable-select-with-action.tsx` | Fused selector and named trailing action with existing disabled state. Keep shell flattening inside the composition. | Documented. |
| Multiple choice | `components/recipes/form/category-selector.tsx`, `components/planner/family-member-multi-select.tsx` | MultipleSelector default export with Option values and existing chips. Preserve fixed/disabled semantics and wrapping. | Documented API; icon-action accessibility and nested styling policy unresolved. |
| Exclusive choice | `components/log/log-person-select.tsx`, `components/ui/segmented-control.tsx` | Existing joined person selection with controlled value and group name; recipe preferences retain their existing icon/label mapping. | Documented. No new option-count cap or universal icon-only variant. |
| Separated filter chips | `components/catalog/shopping-item-form.tsx`, `components/ui/segmented-filter-button.tsx` | Visibility uses matching radiogroup/radio state. Other existing chips use pressed state when independently toggled. | Documented; do not force independent toggles into radio semantics. |
| Date picking | `components/planner/date-range-picker.tsx`, `components/log/log-duplicate-entry-dialog.tsx` | WeekPicker owns the date-range/availability/portal composition; DatePicker owns single ISO dates. Distinguish local React Aria imports from catalog primitives. | Documented; no universal replacement of one by the other. |
| Person and date navigation | `components/log/log-navigation-controls.tsx` | Toolbar below 768px (person Select, stepper with fixed-width date button); one fixed-width trigger from 768px opening a searchable person list beside the calendar. Both render, CSS toggles them. Controls keep their position across views and days. | Documented for the date-based Log; plan-owned logs keep `LogTopbarControls`. |

## Content And Tasks

| Pattern | Reuse / Source Evidence | Existing Boundary | Status |
| --- | --- | --- | --- |
| Recipe image card | `components/recipes/recipe-card-body.tsx` | Shared Card/CardHeader composition, image placeholder, title, outline time badge and semantic protein category badges. Card body spacing is approved composition. | Documented. |
| Planner slot card | `components/planner/planner-slot-card.tsx` | Existing equal-height cards with image/selection/allocation overlays, metadata rail, title/audience and bottom-aligned actions. Keep existing checked state and custom-meal parity; no ingredient preview. | Documented product rules; individual legacy restyles are not blanket permissions. |
| Batch summary | `components/planner/plan-batch-dialog.tsx` | Existing allocation summary and destructive outlined Remove batch action. Scheduled position stays semibold; only the secondary storage suffix is regular weight. | Documented; no new general Badge typography exception. |
| People nutrition | `components/recipes/recipe-page/people-section.tsx`, `components/recipes/nutrition-person-summary.tsx` | Flat per-person Card, existing selected Cooking For audience, preference icon plus visible secondary badge text, editable kcal and outline macro readouts. Neutral has no badge. | Documented. Older prose and current spacing/title typography differ; do not invent a new resolution or enforce those disputed details. |
| Catalog rows | `components/ingredients/ingredient-row.tsx`, `components/catalog/shopping-items-list.tsx` | Shared identity, filter and responsive row language; preserve domain-specific metadata and actions. Catalog Create item offers Ingredient and Shopping item. | Documented; source differences are not permission to invent a third pattern. |
| Rolling-meal ledger | `components/storage/rolling-meals-ledger.tsx`, `components/storage/rolling-meals-actions.tsx` | Existing responsive ledger, desktop selection and mobile contextual actions. Selected rows keep accent tint; deeper border tint is hover-only, not focus-within. | Documented. |
| Planner bulk selection | `components/planner/plan-view.tsx`, `components/planner/planner-bulk-actions-footer.tsx` | Preserve current selection and bottom-toolbar behavior. This is not interchangeable with grocery completion or rolling-ledger selection. | Existing reuse point; a unified mobile bulk-selection policy is unresolved, not enforced. |
| Cooking checklist | `components/planner/plan-meal-checklist.tsx` | Breakfast/Lunch/Dinner groups above the planner; unique meals, partial indeterminate state and existing checked visuals. Reuse live plan-derived behavior. | Documented product rules, not a generic Checkbox limit. |
| Grocery completion | `components/groceries/groceries-persisted-item-row.tsx` | Existing optimistic bought-state behavior with rollback. Completion is not bulk selection. | Documented. |
| Log editing | `components/log/log-meals-panel.tsx` | Existing person/day intake task, inline desktop editing and phone bottom Sheet. Preserve that feature's flow. | Documented feature composition; no generalized device-to-overlay rule. |
| Navigation rows | `components/planner/plan-history-list.tsx` | Existing bordered navigation surface with icon/title/chevron and focus ring; reuse for that task rather than inventing a table requirement. | Documented current reuse point. |

Badges keep shared typography, semantic variants, muted details and tabular numeric values. Icons/dots can be semantic children, not an icon-only Badge variant. Preserve native accessible tables because this system has no Table primitive. Do not infer raw-element bans from a primitive's internal implementation.

## Feedback And States

| Pattern | Reuse / Source Evidence | Existing Boundary | Status |
| --- | --- | --- | --- |
| Confirmation | `components/groceries/groceries-delete-list-dialog.tsx`, `components/ui/alert-dialog.tsx` | Consequence text, explicit cancel and confirmation; quantity editing remains a separate form task. | Documented. AlertDialogAction destructive styling lacks a public variant; its general restyle contract is unresolved. |
| Form overlays | Existing feature dialogs plus `components/ui/dialog.tsx`, `sheet.tsx`, `drawer.tsx` | Keep feature-specific titles, close/focus handling and existing state APIs. Reuse complete features where possible. | Universal Dialog/Sheet/Drawer choice is unresolved, not enforced. |
| Autosave feedback | `components/topbar-save-status.tsx`, `components/context/topbar-context.tsx` | Existing reserved header feedback slot beside page actions; no in-flow status row that shifts content. Explicit Save buttons change their own label while saving. | Placement documented; success/error outcome contract remains unresolved, not certified. |
| Loading | Feature `*-skeleton.tsx` files and `components/ui/skeleton.tsx` | Initial feature-shaped skeletons, in-place list pulses on updates and existing append spinner behavior. Skeleton geometry is not permission to restyle loaded controls. | Documented. |
| Empty states | `components/planner/plan-current-empty.tsx`, `components/recipes/grid-empty.tsx`, `components/storage/storage-list.tsx` | Preserve the difference between first use, no matches, completion and unavailable data; actions must match the task. Log remains usable without a plan. List and grid empty states use the composition below. | Documented rule and composition; no shared component exists yet, so the markup is repeated per feature. The legacy log-context branch in PlanCurrentEmpty is not a recommended new dependency. |
| Inline errors | `components/catalog/shopping-item-form.tsx`, `components/ui/alert.tsx` | Existing destructive Alert with task-specific title and error description; field errors remain associated with controls. | Documented. |
| Toasts | `app/layout.tsx`, `components/ui/sonner.tsx` | Existing themed Toaster; toast calls from external sonner remain external API usage. | Documented host; no new duration/count/position rules. |

### Empty-State Composition

`RecipeGridEmpty` and the Storage empty state use this composition. Copy it rather than designing a variant:

```tsx
<div
  role="status"
  aria-live="polite"
  className="flex flex-col items-center justify-center gap-comfort rounded-xl border border-dashed border-border bg-card px-empty-x py-empty-y text-center"
>
  <div
    className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground"
    aria-hidden="true"
  >
    {/* Lucide icon or IngredientIcon related to the content */}
  </div>
  <div className="space-y-cozy">
    <p className="type-title text-foreground">{title}</p>
    <p className="max-w-sm type-body-relaxed text-muted-foreground">{description}</p>
  </div>
  {/* Optional action: a Button or Button asChild + Link */}
</div>
```

- The title says what's missing ("No archived recipes"). No-match titles name the cause ("No recipes match these filters").
- The description is one sentence: what will appear here, or how to get past it ("Try changing or clearing your filters.").
- An action is optional. When present, it matches the state, as the Empty states row above requires.
- Add `col-span-full` inside grids. Don't change the surface, radius, border or icon circle per feature.

## Unresolved Boundaries

Do not enforce a guessed overlay taxonomy beyond the documented task-panel/menu distinction, numeric density limit, missing component preference, icon-action accessibility fix, success inference, or source-specific restyle merely because it appears in this catalog. NavigationMenu and the React Aria TextField module have no observed product callers; their module status is unresolved. Existing loaded APIs are retained, not deleted or promoted to mandatory replacements.

This part adds only metadata and catalogs. Parent-owned `DESIGN.md` and `AGENTS.md`, runtime primitives and unrelated product code remain untouched by this work. Future validator/lint changes must respect the status and source/import resolution contract in the component catalog.
