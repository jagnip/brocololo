---
name: Turniply
description: Existing meal planning and food logging interface
colors:
  primary: "oklch(0.72 0.165 13.4)"
  background: "oklch(0.992 0.008 350)"
  foreground: "oklch(0.372 0.044 257.3)"
  card: "oklch(1 0 0)"
  muted-foreground: "oklch(0.554 0.046 257.4)"
  border: "oklch(0.941 0.024 12.4)"
typography:
  heading:
    fontFamily: Quicksand
    fontSize: 1.875rem
    fontWeight: 700
    lineHeight: 2.25rem
    letterSpacing: -0.02em
  body:
    fontFamily: Geist
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.25rem
rounded:
  sm: 0.375rem
  md: 0.5rem
  lg: 0.625rem
spacing:
  tight: 0.25rem
  item: 0.5rem
  comfort: 0.75rem
  block: 1rem
  empty-x: 1.5rem
  empty-y: 3.5rem
---

# Turniply Design System

## Overview

Preserve the incumbent visual identity: rose accents, light canvas, slate text, rounded controls, Quicksand headings, and Geist body text. This document records the existing system in `app/globals.css`, not a new visual direction. CSS remains the source for theme-specific values, including dark mode.

## Colors

Use semantic Tailwind roles backed by CSS variables: `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `muted-foreground`, `border`, and `destructive`. Preserve existing category and nutrition palettes. Do not introduce one-off color values.

## Typography

Use one preset per role from `app/globals.css`; do not set font size, weight, case or tracking locally.

- `type-h2`: section heading, Quicksand. Pages have no in-page title, because the header names the page. `type-h3` is only for the sidebar wordmark.
- `type-title`: card, row and empty-state titles, Quicksand.
- `type-label`: group label over a cluster of rows, in sentence case with muted foreground.
- `type-overline`: the eyebrow, the only uppercase style. Geist 11px, 600, 0.06em tracking, muted foreground. Use it for form field labels, matrix column headers and ingredient group headings.
- `type-body`: body and form text. `type-caption`: meta and descriptions, muted. `type-metric`: headline numbers, tabular.

Forms:

- Every field label is `Label` or `FormLabel`, which renders the eyebrow. Do not override its size, case or colour.
- Mark optional fields with the `optional` prop, never with "(optional)" in the text. Its sentence-case, muted caption marker is the only exception to the eyebrow.
- Typed values, units after a control (meals, default portions, kcal) and person names use body text in foreground colour, not muted.
- Placeholders are muted, regular weight, and only give examples ("e.g. Lidl, Tesco"). Never repeat the label ("Enter calories").
- Field descriptions use `type-caption` muted.
- Checkbox rows use a native `<label>` wrapping the Checkbox, not `Label`. Their selected state changes colour, never weight.
- Errors colour the label destructive through `FormLabel`.
- Nutrition readouts (kcal, fat, carbs, protein) use the outline Badge. Do not use the rose default badge for numbers.

Keep numerical nutrition values tabular.

Badges across the app inherit the Badge primitive's text-xs, semibold typography, including nested text and per-person ingredient shares. Do not override badge font size, weight, or line height locally. Preserve semantic variants, muted details, and tabular numerals where relevant. Do not introduce an icon-only badge variant.

## Layout

Use the existing `page-container` and Tailwind spacing scale (one unit = 0.25rem), plus named spacing tokens above. Existing layouts use wrapping flex controls and responsive meal grids. Mobile navigation uses the sidebar sheet; desktop supports expanded and icon-only navigation.

Meal Plan and Log are peer destinations. Meal Plan owns household meal editing, dates, deletion, and grocery generation. Log owns person/day selection and actual intake, independent of a plan. Log uses Day and weekly Summary views; matching planned meals are optional suggestions, never recorded intake. Breadcrumbs identify the destination; omit duplicate page titles, descriptions, and counterpart buttons. Use the sidebar to move between destinations. Do not duplicate navigation as Manage/Track tabs.

Rolling meals remains at `/storage` and is labeled Rolling meals in navigation and breadcrumbs. Show independent Cooked and stored and Planned, not cooked sections with matching responsive list cards. Planned meals are grouped as From your latest plan, From earlier plans, and only when required Not in a plan. Place the meal name above its meal count; a meal is one planned occurrence regardless of audience size. Cooked cards append `Cooked for` and comma-separated audience names. Omit occasion, custom, date, and source labels. Expose a visible outlined Stop rolling action on each planned card; it prevents selected meals from being suggested in future plans without changing saved plan slots or completion state. Keep Adjust only for unassigned meals.

Meal Plan's cooking checklist sits above the unchanged daily planner. Group unique meals under Breakfast, Lunch, and Dinner, with three columns on desktop and stacked groups on mobile. Rows contain only a Checkbox, small thumbnail, meal name, and planned-slot count. Group counts show unique meals left to cook; partially checked meals count until all matching slots are checked. Omit an overall heading, progress count, helper text, row subtitles, and Reset/Hide controls. Checking a row updates all matching slots in the current plan; partial completion uses an indeterminate checkbox. Checked rows stay in place with muted text and grayscale thumbnails. Reuse the existing daily-card checked state without changing card markup or styling.

Rolling meals initialize once from the four newest created plans' unused scheduled meals and Storage meal counts. The newest plan containing a meal identity determines rollover: fully completed scheduled groups with no Storage suppress matching older meals, partial groups roll only unfinished scheduled quantities, and positive Storage remains available. Unchecking a completed meal recalculates this behavior without persisted completion metadata. Repository recipes use recipe ID identity; custom meals use meal type, normalized name, and ingredients. Placement uses the new plan's eaters. Keep the selector and editable meal counts, omit the import button, and preserve user removals during regeneration. Custom rolling meals stay in their source meal type and behave as non-batch repeats. Batch recipe entries expose an unchecked-by-default Already cooked checkbox, meaning 10 minutes preparation and total time. Already cooked takes precedence over Rolled over in the card metadata rail. Grocery selection offers fresh quantities checked by default and rolled-over/already-cooked quantities unchecked but selectable, including custom meals. Keep these sources separate when the same meal has both, and include available quantities only on explicit opt-in. Storage is editable for all batch recipes except Already cooked batches. Recipe slots may include anonymous extra portions: each is one unadjusted base serving, included in ingredients, groceries, and cooking links, but excluded from meal counts, Storage, logs, nutrition, and rollover. Custom meals do not support extras.

Automatic generation puts any unscheduled remainder of an uncooked batch in Storage with its source meal's cooking audience. Scheduled meals plus Storage must equal the requested batch count; rolling batches use their remaining rolling count rather than the recipe default. Stored rolling meals count as allocated and must not be allocated again. Already cooked batches and non-batch repeats do not receive automatic Storage rows. Preserve existing Storage rows when filling empty slots.

Manual placement schedules only explicitly chosen slots for an uncooked batch; its remaining requested meals enter Storage with the placement audience rather than filling future slots. Adding another slot to that batch consumes Storage, preferring a row with the same audience. The existing batch badge is the only allocation feedback. Removing scheduled meals does not restore Storage.

New planner forms default all breakfasts and weekday lunches to the self household member (Jagoda in the current household). Weekend lunches and all dinners default to the whole household. These are initial selections only; preserve audience edits and saved-plan audiences.

Recipe preferences appear after Planner settings and before Ingredients in the editor, without a description. Each household member gets the existing SegmentedControl beside their name in a compact, aligned two-column layout, including on mobile. Use Lucide ThumbsDown for Avoid, Minus for Neutral, ThumbsUp for Like, and Heart for Love in square icon segments with accessible text and hover titles. Neutral means no stored row. Like and Love count toward a soft target of roughly half the repository recipe slots for each meal type and retain persistent bonuses averaged across all assigned eaters: Like contributes up to 0.875 points and Love up to 1.75. Existing filled recipe slots and generated batch continuations count toward the mix; custom meals do not. Recency and repeat scoring rotate recipes within the preferred category, while eligibility constraints and explicit rolling meals can override the target. Any eater's Avoid vetoes automatic selection, including rolling recipes, but manual placement and existing filled slots remain allowed. Generated batch continuations retain their source audience.

Recipe detail's People module replaces the Nutrition section beside the photos, retaining its mobile position. Show one Card per selected Cooking For member in household order, matching Meals to shop for: rounded-md corners, p-4 padding, no shadow, gap-3 between cards, and muted hover/focus-within surfaces. Each card's header pairs the person's medium-weight body name with a read-only secondary preference badge using the editor's icon and a visible Avoid, Like, or Love label in shared badge typography with muted text. Neutral preferences have no badge; retain the selected person's card and nutrition. The editor still offers Neutral. Below the header, show editable calories followed by fat, carbs, and protein without a Per serving caption; nutrition remains per serving. Keep the nutrition reset action beside People. Hide the entire card for members outside Cooking For, and restore it with its nutrition and saved preference when reselected. Cooking For continues to manage portions; omit the separate Preferences section. Preserve existing card tokens, wrapping controls, and long-name handling.

## Elevation & Depth

Planner cards use the dedicated metadata rail layout: image with selection and batch/Storage overlays, then a muted rail with New, Rolled over, or Already cooked on the left and the recipe time badge on the right. Already cooked takes precedence. This replaces the previous inline meal-description status pattern. Populated cards omit meal occasion and show household names in household order plus +N extra portions directly below the title. Custom meals show their named audience and New, without a time badge or extras. Cards, including empty slots, share the same height; titles and audiences allow two lines, supporting ingredient content scrolls within available space, and actions remain bottom-aligned. Preserve existing checked states and actions.

Preserve existing `shadow-xs` and rose-tinted `shadow-rose-sm/md/lg/xl` tokens from `app/globals.css`. Do not add decorative elevation to page headers.

## Shapes

Custom-meal cards use the same card body structure as recipe cards: title, audience, and bottom-aligned actions. Do not show ingredient previews on either card type; keep custom ingredient editing inside the meal editor.

Planner card titles occupy exactly one line and truncate with an ellipsis. Keep the full meal name in the title attribute for hover; audience text can still wrap independently.

Exception to shared badge weight: the planner card batch badge keeps its scheduled position semibold, but the secondary "N in storage" suffix uses regular weight.

Planner card audience summaries use middots between household names and anonymous portions, without a plus sign: Jagoda · Nelson · 3 extra portions. Do not reserve empty second lines beneath short titles or audiences. Keep the cards compact and equal height, with the Remove meal action separated on the far right of the action row.

Use existing radius tokens and primitive defaults. Cards and dialogs use the existing rounded and bordered surface language.

## Components

- `components/ui/`: immutable base primitives, including Sidebar, Button, Select, Tabs, AlertDialog, Skeleton, and Breadcrumbs. The one approved exception is form typography: `Label`, `field`, `form`, `setting-grid-field` and `searchable-select` carry the Forms rules above.
- `AppSidebar`: shared navigation with one active peer destination and mobile dismissal on selection.
- `PlanSwitcherSelect`: existing breadcrumb or in-page plan switching.
- `PlanEditor`: household meal arrangement and editing.
- `PlanBatchDialog`: scheduled batch summary and destructive outlined Remove batch action, opened from batch badges in Create and Manage plan. Storage editing is available for all batch recipes except Already cooked batches. Uncooked Storage quantities contribute to batch totals, cooking links, and grocery selection; cooked batches ignore Storage quantities.
- `PlanMealChecklist`: grouped cooking checklist composing Checkbox, Label, and existing recipe-image handling; derived from the editor's live plan.
- `LogDayViewController`: day-first actual intake with a weekly Summary view.
- `LogDayPersonToolbarControls`: existing date navigation and person selection.
- `PlanCurrentEmpty`: actionable no-plan state for Meal Plan and Groceries; Log remains actionable without a plan.
- `TopbarConfigController`: contextual breadcrumbs and actions.
- `PeopleSection`: recipe-detail household preferences and per-serving nutrition, composing `Card`, `NutritionPersonSummaryRow`, `Badge`, and `EditableCaloriesField` with the Meals to shop for card styling.
- `Catalog`: one destination with identical Ingredients and Shopping items tabs, composed with the existing Tabs primitive. Both views share filters, list-row structure, spacing, states, and responsive behavior; only their data and domain-specific metadata differ. The stable Catalog action is `Create item`, which offers Ingredient and Shopping item choices.
- Recipe repository lifecycle: My recipes defaults to Active and exposes an Archived peer view using the existing Tabs primitive while preserving filters. Archiving is immediate and reversible from recipe detail. Archived recipes remain viewable and editable but cannot be selected for new planning or logging. Permanent deletion is only available for archived recipes and is blocked when a plan or log references the recipe.

Reuse these components; compose primitives rather than modifying `components/ui/`. Preserve their hover, focus, disabled, loading, and error patterns. Display saving feedback next to the page task.

Plan, Log, and Groceries switchers show only the five newest created plans. Older plans remain stored and accessible by direct link; their date range is a static breadcrumb until the all-plans page is introduced.

## Do's and Don'ts

- Keep planning and recorded intake distinguishable by headings and controls, not a new palette.
- Keep plan-management and destructive actions on Meal Plan, not Log.
- Preserve existing data, grocery behavior, and old saved links.
- Keep toolbar controls wrapping on mobile and keyboard accessible.
- Grocery category applicability controls Catalog filters and forms only. Supermarket layout editing and grocery sections always include every configured category, including Shopping-item-only aisles.
- Do not add arbitrary pixel values, new fonts, or near-duplicate components.
