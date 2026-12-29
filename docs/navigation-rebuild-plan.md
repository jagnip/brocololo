# Navigation rebuild + native-feeling PWA plan

Status: proposal, not yet decided. Date: 2026-12-27.

Goal: fix the navigation structure once, then make the web app an installable PWA that feels as close to a native app as the platform allows, including camera, push notifications and dictation.

Decision: **PWA is the main path.** No paid Apple Developer account. A native Expo app is a later, optional step (a learning project, or if the app goes public). See section 7.

## 1. Skills by phase

The phases match the steps in section 2.

### Phase 1 — Map what exists

| Skill | Use |
|---|---|
| `impeccable` (critique / audit) | Review the current navigation at desktop and mobile width: structure, mental load, responsive behaviour |
| `emil-design-foundations` | Check navigation, hierarchy and button priority |
| `emil-mobile-native` | Baseline audit of what feels wrong on a phone today |

### Phase 2 — Decide the structure

| Skill | Use |
|---|---|
| `emil-ui-research` | How good apps (Mealime, Paprika, etc.) handle tabs, plan lists, grocery lists and grouping |
| `matt-grilling` | Stress-test the proposed structure (section 4) before committing |
| `emil-prototype` | 2–3 versions of the mobile tab bar, the desktop sidebar grouping and the All plans screen behind a live picker, tried on a phone |

### Phase 3 — Navigation shell (desktop + mobile)

| Skill | Use |
|---|---|
| `impeccable` (adapt / polish) | Build and refine the new screens within DESIGN.md |
| `emil-component-design` | API for the new shell pieces (tab bar, mobile header) so pages declare their header instead of the shell knowing every route |
| `emil-ui-review` | Review each navigation PR before merging |

### Phase 4 — PWA foundation

| Skill | Use |
|---|---|
| `emil-mobile-native` | Safe areas, `100vh`, input zoom, overscroll, keyboard, sticky hover, tap targets |
| `emil-forms-and-inputs` | 16px inputs against iOS zoom, keyboard types, submit behaviour |
| `emil-performance` | Fast startup, prefetching, long lists, offline caching |

### Phase 5 — Native feel

| Skill | Use |
|---|---|
| `emil-apple-design` | iOS-style springs, momentum, interruptible transitions, materials |
| `emil-gestures` | Edge swipe-back, swipe-to-dismiss sheets, swipe actions on rows, pull-to-refresh |
| `emil-animate` | Screen push/pop transitions, sheet and tab motion |
| `emil-choreograph` | Coordinating screen transitions with headers and tab bar |
| `emil-interaction-details` | Press feedback timing, long press, snap points, thresholds |
| `emil-interrupt-ui` | Transitions and sheets that never block or jump on fast taps |
| `emil-touch-and-accessibility` | Tap targets, hover vs touch, focus, screen readers, reduced motion |
| `emil-fix-layout-shift` | No content jumping while screens load |
| `emil-ui-polish` | Final details pass |

### Phase 6 — Device features (camera, push, dictation)

| Skill | Use |
|---|---|
| `matt-research` | Check current iOS Safari support for each Web API before building |
| `matt-tdd` | Server pieces: push subscriptions, scheduled sender, upload URLs |

### Phase 7 — Release check

| Skill | Use |
|---|---|
| `emil-prep-for-prod` | Accessibility, performance, mobile, states, leftovers |
| `emil-break-ui` | Worst-case data on small screens: long names, empty lists |

## 2. Approach

1. **Map what exists.** List every screen, its job, and how often it's used on a phone vs desktop.
2. **Decide the structure** (section 4). Grill it, then update DESIGN.md.
3. **Build the navigation shell:** bottom tab bar on mobile, grouped sidebar on desktop, All plans list, list → detail → edit order, route cleanup.
4. **PWA foundation:** manifest, icons, splash screens, standalone mode, service worker, safe areas.
5. **Native feel pass** (section 5), tab by tab, starting with phone-heavy tabs (Groceries, Log, Plan).
6. **Device features** (section 6): camera, push notifications, dictation.
7. **Release check** on a real iPhone, installed to the Home Screen.

The mobile web work is the main work now, not throwaway. The structure decisions also carry over to a later native app.

## 3. Current problems

1. **Eight equal items behind a hamburger menu** (`components/app-sidebar.tsx`): My recipes, Meal plan, Rolling meals, Log, Catalog, Groceries, Saved lists, Settings. On mobile every switch takes two taps and nothing on screen shows where you are. Standard mobile pattern: bottom tab bar with 4–5 items.
2. **Plans have no list screen.** `/plan` and `/groceries` redirect to the current plan, the switcher shows only the 5 newest plans, and older ones only open from a direct link. A dropdown is standing in for a missing screen.
3. **Grocery features are split up.** Groceries belongs to a plan but sits at the top level; Saved lists is a separate top-level item for the same job.
4. **Rarely used setup screens take top-level space.** Catalog and Settings are seldom-used configuration but get the same weight as Log.
5. **Breadcrumbs do the navigating on mobile.** The 56px top bar holds breadcrumbs, the plan switcher, action buttons and an overflow menu. Breadcrumbs are a desktop pattern; mobile headers are usually back button, title, one main action.
6. **Rolling meals is cut off from planning.** It's a separate destination though it only makes sense alongside plans.
7. **No PWA setup.** No web app manifest, no service worker, no Home Screen icons.
8. **Code signals:**
   - `components/app-topbar.tsx` keeps about 11 route-matching patterns just to choose loading placeholders. The shell knows about every page, which makes every change risky.
   - Ingredients exist under both `/ingredients` and `/catalog/ingredients`.

## 4. Proposed structure (starting point to grill)

```
Tabs / groups:  Plan · Log · Groceries · Recipes · More

Plan       → Current plan (default) ⇄ All plans list → plan detail
             Rolling meals as a section/segment inside Plan
             "New plan" as the header's main action
Log        → Day view (unchanged), Summary
Groceries  → Current list, Saved lists, past lists (follow their plans)
Recipes    → List → Detail → Edit
More       → Catalog, Settings, Account
```

- **Mobile:** bottom tab bar with these five tabs. Each tab remembers its own screen and scroll position when you switch away and back. Header: back button, title, one main action; extra actions in an overflow menu. No breadcrumbs.
- **Desktop:** the sidebar shows the same five groups with sub-items (e.g. Plan › Current / All plans / Rolling meals). Breadcrumbs stay.

### DESIGN.md conflicts to resolve

DESIGN.md currently says:

- mobile navigation uses the sidebar sheet (→ bottom tab bar);
- the switchers show the five newest plans "until the all-plans page is introduced";
- Rolling meals stays a separate destination at `/storage`.

Update these once the structure is decided.

### New components needing approval

Per DESIGN.md, new components need sign-off before building:

- **Bottom tab bar:** no existing primitive covers it.
- **Mobile header** (back button, title, main action): may compose `Button` + the existing overflow menu.
- **Bottom sheet / drawer:** `components/ui/` has `sheet.tsx` and `dialog.tsx` but no swipeable drawer. Option: add shadcn's Drawer (built on vaul) as a new primitive.

## 5. Native feel techniques

### Installed app basics

- Web app manifest with `display: standalone`, icons, `theme_color`, `background_color`.
- `apple-touch-icon` and iOS splash screens, so launching doesn't flash white.
- `viewport-fit=cover` + `env(safe-area-inset-*)`, so the tab bar sits above the Home indicator and content clears the notch.
- Status bar styling that matches the canvas.

### Navigation and motion

- Bottom tab bar with active state and press feedback.
- Push/pop screen transitions using the View Transitions API (Safari 18+), falling back to no animation.
- Edge swipe-back gesture. Standalone mode has no browser back button, so every screen also needs a visible back button.
- Per-tab stacks: switching tabs keeps each tab's screen and scroll position.
- Bottom sheets for pickers and quick actions in place of centered dialogs on mobile, with swipe-to-dismiss.
- Swipe actions on list rows where useful (e.g. check off a grocery item).

### Touch details

- 16px minimum input font size (stops iOS zooming in).
- Disable the grey tap highlight; use the design system's active states.
- No hover-only interactions; hover styles only on devices that support hover.
- `overscroll-behavior` to stop the whole app rubber-banding; `touch-action` on draggable areas.
- `user-select: none` on controls, never on content.
- Tap targets at least 44×44pt.

### Speed

- Optimistic updates (checking items, logging) so taps respond instantly.
- Prefetch the tab roots; skeletons sized to real content.
- Service worker cache, so the app opens instantly and the grocery list works offline.

### Known limits on iPhone

- No haptics (Safari doesn't support vibration).
- No widgets, Live Activities or background tasks.
- iOS can clear stored offline data if the app goes unused for a while.
- Push only works after adding to the Home Screen; delivery is less dependable than native.
- Gestures and transitions are close, but never identical to native.

## 6. Device features

### Camera

- Photo field with `capture` opens the camera directly (recipe photos).
- Live camera view (`getUserMedia`) if barcode scanning is wanted, using a JavaScript library such as zxing.
- Uploads go straight to Vercel Blob (already used) through client uploads.

### Push notifications

- Web Push with VAPID keys (free, no Apple account needed).
- Service worker receives pushes and opens the right screen on tap.
- Server: Prisma model for push subscriptions, endpoint to register one, sender (e.g. `web-push` library), scheduled job (e.g. Vercel Cron) for plan-aware reminders.
- iOS 16.4+, Home Screen install required. Ask for permission after a tap (e.g. "Turn on reminders"), never on load.

### Dictation

- The iOS keyboard dictation button already works in every text field.
- For dictating to an in-app agent: record with `MediaRecorder`, send the audio to a transcription API on the server.

### Extras worth considering

- Screen Wake Lock API: keep the screen on while cooking (Safari 16.4+).
- App badge on the Home Screen icon (iOS 16.4+, installed apps).
- Web Share API: share a grocery list through the native share sheet.

### Open decisions

1. Camera for: recipe photos, barcode scanning (Catalog/Groceries), or reading a recipe from a photo?
2. Notifications for: logging reminders, cooking/prep reminders, grocery-day reminders, or household sharing?
3. Offline: does the grocery list need to work fully offline in the shop, including checking items off?
4. Which transcription API for dictation, if the in-app agent is planned?

## 7. Later: native app (optional)

Not needed for this app. Reasons to revisit: learning native design, or making the app public.

- **Stack:** Expo (React Native). Personal use on iPhone needs the Apple Developer account ($99/year); Android is free.
- **What carries over:** the structure in section 4, DESIGN.md tokens, Clerk auth (Expo SDK), Zod schemas and pure TypeScript domain logic (generation, rollover, groceries, nutrition).
- **What doesn't:** the UI components (shadcn, Radix, dnd-kit are browser-only), and the server actions, which a native app can't call.
- **Prep work:** monorepo (`apps/web`, `apps/mobile`, `packages/core`) and an API layer (tRPC or REST + Zod) in place of server actions. Push tokens move from Web Push to `expo-notifications`; camera to `expo-image-picker` / `expo-camera`.
- **Skills then:** `matt-codebase-design` (shared package and API seams), `emil-animate-expo`, `emil-gestures`, `emil-touch-and-accessibility`.

## 8. Phase 1–2 results (2026-12-28)

### Phase 1 findings

- **`impeccable` critique: 22/40 (Acceptable).** The content is product-specific; the shell is a generic sidebar dashboard. Snapshot: `.impeccable/critique/2026-12-28T21-40-23Z__components-app-sidebar-tsx.md`.
  - P0: mobile wayfinding is hamburger + breadcrumb only. Switching takes 2 taps from the top-left, there's no back in a standalone PWA, and nothing sits in the thumb zone.
  - P1: the mobile header overflows at about 375px. Catalog clips its Shopping items tab; the plan week label gets about 50px.
  - P1: older plans and grocery lists are unreachable. The groceries switcher was removed in `4388ec1`, and plans have no View grocery list link.
  - P2: flat 8-item sidebar with no visible desktop collapse; copy drift ("Manage tab" empty state, "List library" vs "Saved lists", a Log empty state that contradicts PRODUCT.md).
  - P3: the previous page's topbar config stays for 2s after navigating.
- **`emil-mobile-native` baseline:**
  - Zoom is disabled (`app/layout.tsx`: `maximumScale: 1, userScalable: false`), which fails WCAG 1.4.4.
  - Inputs are 14px (`components/ui/input.tsx`, `select.tsx`).
  - No `viewport-fit=cover`, safe areas, manifest, service worker, apple-touch-icon or `theme-color`.
  - Nav targets are 36px; the breadcrumb switcher is about 20px.
  - The hamburger shows below 1024px but `useIsMobile` switches at 768px.
- **`emil-design-foundations`:**
  - Plan detail's visible action (Create plan) is the rare one, while frequent actions (Generate grocery list, Edit dates) sit in ⋯.
  - The unused `components/log/log-topbar*.tsx` still holds "Meal plan › Log" breadcrumbs.
  - Settings carries the same weight as Meal plan.

### Phase 2 research (`emil-ui-research`)

| Finding | Who | How I know | For us |
|---|---|---|---|
| Tab bar is for navigation, not actions; keep it visible on pushed screens; single-word labels; avoid overflow "More" tabs | Apple HIG | Documented ([tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)) | 5 single-word tabs, always visible. A center "+" is an action, so it bends this rule; only the Week direction does it. |
| Each tab is its own stack and tabs never interact; back is non-linear | Ionic | Documented ([React navigation](https://ionicframework.com/docs/react/navigation)) | Per-tab stacks; re-tapping a tab pops to its root |
| Meal planner app with three tabs: Cook, Plan, Shop; the Shop list comes from the planner | Plan to Eat | Documented ([getting started](https://learn.plantoeat.com/help/getting-started-the-app)) | Plan and Groceries deserve their own tabs |
| Diary is home; a "Today" entry in the bottom nav; Plans and Progress either side of a central + | MyFitnessPal | Support docs (search result, not opened) | Supports the Today and Week directions |

Couldn't check: live app screens (no browser tooling); Material 3 navigation bar specs (the page renders client-side); whether vaul is still maintained (shadcn's newer drawer uses Base UI).

### Decisions made in the user's name (`matt-grilling`, self-answered)

1. **Phone tasks:** shopping, logging, checking off cooked meals. **Desktop tasks:** creating plans, editing recipes, Catalog.
2. **Top level:** at most 5 tabs. Catalog and Settings leave the top level. Saved lists joins Groceries, and Rolling meals joins Plan.
3. **Every pushed screen** gets a visible back button plus an edge swipe-back. Breadcrumbs stay on desktop only.
4. **Transitions:**
   - Tab switch is instant, with no animation.
   - Push is 420ms on `cubic-bezier(0.32, 0.72, 0, 1)`; pop is 300ms.
   - Press feedback is `scale(0.97)` for 150ms.
   - Reduced motion falls back to an opacity crossfade.
5. **Sheets in the prototype** use the existing `Sheet` primitive (`side="bottom"`). Swipe-to-dismiss needs a new Drawer primitive (open decision).
6. **Universal fixes, whichever direction wins:**
   - Re-enable zoom, and make inputs 16px on touch devices.
   - Add `viewport-fit=cover` with safe areas, a manifest, icons and `theme-color`.
   - Add a `<nav>` landmark and `aria-current`.
   - Clear the topbar config when the route changes.
   - Fix the copy drift.
   - Restore access to past grocery lists.

### Options to decide (prototype: `/proto/nav-shell`)

| # | Direction | Axis | Tabs | How plan history works | When it wins | Cost |
|---|---|---|---|---|---|---|
| 1 | Current | Baseline | Hamburger, 8 items | 5-plan breadcrumb select | — | All the Phase 1 issues |
| 2 | Tabs | Object-centric | Plan · Log · Groceries · Recipes · More | Pushed "All plans" list from This week; Past lists in Groceries | Most conventional; maps 1:1 to DESIGN.md's peer destinations; least risk | Two taps to reach history; Log and Plan stay separate when cooking and eating happen together |
| 3 | Today | Time-centric | Today · Plans · Groceries · Recipes · More | Plans tab is the list, with the current week pinned | Opening the app at mealtimes lands on cook + log in one screen | Today mixes planned and eaten, so headings must keep them apart (DESIGN.md Do's); this week's plan is one tap deeper |
| 4 | Week | Week as the unit + capture | Plan · Groceries · ＋ · Log · Recipes | Shared ‹ week › strip on Plan and Groceries; tap the label to jump to any week | Removes switchers and the All plans screen; one ＋ for log, grocery item and recipe photo (camera) | The center ＋ is an action in the tab bar (bends the HIG); setup is hidden behind the avatar |

### Decision (2026-12-28)

**Tabs**, decided from the `/proto/nav-shell` prototype (now deleted). Built into the real app (Phase 3):

- **Mobile (below `md`, 768px):**
  - Bottom tab bar: Plan · Log · Groceries · Recipes · More.
  - Each tab remembers its last screen (sessionStorage); re-tapping the active tab returns to its root.
- **Mobile header:**
  - Back button to the parent screen. The target comes from breadcrumbs, not browser history, so it works in a standalone PWA.
  - Title: tab roots get a large left-aligned title; other screens get a centered title.
  - Actions that have an icon collapse to 44px icon buttons.
  - View controls (Active/Archived, Day/Summary, Catalog tabs) move to a second row.
  - The ⋯ menu opens as a swipe-to-dismiss Drawer (vaul).
- **Tab roots:**
  - The current plan (the one `/plan/current` opens) and the current grocery list (the one `/groceries/current` opens) have no back button.
  - On mobile they show shortcuts: All plans and Rolling meals; Past lists and Saved lists.
- **New screens:**
  - `/plan/all` (All plans): current and upcoming plans first, then past plans by month.
  - `/groceries/past` (Past lists).
  - `/more`: Catalog, Settings, account.
- **Desktop sidebar** (md and up), grouped:
  - Meal plan › All plans, Rolling meals.
  - Log.
  - Groceries › Past lists, Saved lists.
  - My recipes.
  - Separator, then Catalog and Settings.
  - One highlighted item at a time; the collapse trigger is visible from md up.
- **Breadcrumbs:**
  - Older plans: "Meal plan › All plans › range".
  - Older lists: "Groceries › Past lists › range".
  - Rolling meals: "Meal plan › Rolling meals".
- **Copy fixes:** "List library" → "Saved lists"; the empty grocery list no longer refers to the "Manage tab".
- **Rejected:**
  - Today: mixing planned and eaten meals on one screen risks blurring planning and recorded intake.
  - Week: a ＋ action in the tab bar goes against Apple's guidelines, and setup screens end up hidden behind the avatar.
- **Deferred to Phase 5 (native feel):** animated push/pop transitions, edge swipe-back, per-tab scroll memory.

### Decision: page views live in a header sub-bar (2026-12-29, from `/proto/view-switcher`)

- Direction: **Sub-bar.** Views of one page (My recipes Active/Archived, Log Day/Summary, Catalog Ingredients/Shopping items) sit in a row under the header's main row (`TopbarConfig.subNav`), rendered by the shared `ViewTabs` (Tabs primitive, `line` variant).
- Underlined tabs, `h-11` (44px touch target), `gap-gutter`, rose active text and underline sitting on the header's bottom border; `border-t` separates the row from the title row; `px-gutter` aligns the tabs with page content.
- Mobile: tabs stretch full width (equal segments). Desktop: content width, left-aligned.
- Tabs have no in-page panel (views change the URL), so triggers drop `aria-controls`.
- Rejected:
  - **Header** (pill beside the breadcrumb, the previous pattern): read as a third breadcrumb level or a peer page, competed with header actions, and split the view switch from the content it filters.
  - **Toolbar** (pill as the first in-page control): looked like one more filter.
  - **Heading** (view names as large heading words): too heavy under the mobile large title, and long labels ("Shopping items") took a lot of width.

### Decision: sidebar toggle lives in a sidebar footer brand row (2026-12-29, from `/proto/sidebar-trigger`)

- Direction: **Sidebar footer**, refined into a brand row like product sidebars that sign off with the company wordmark: user menu, then a `border-t` row with the "Turniply" wordmark (Quicksand `type-h3`, muted) on the left and a ghost icon toggle on the right (`PanelLeftClose` / `PanelLeftOpen`, tooltip "Collapse sidebar · ⌘B").
- Collapsed (icon rail): the wordmark hides; only the toggle remains, centered. The header no longer has a sidebar trigger; ⌘B still toggles.
- Not shown on mobile (tab bar navigation; the sheet closes itself).
- Rejected:
  - **Header** (outline button before the breadcrumb, previous): read as page navigation and pushed the breadcrumb right.
  - **Sidebar top** (button beside the logo): crowded the logo block.
  - **Edge rail** (click the sidebar edge / ⌘B only): undiscoverable, and the rail is mouse-only.
- Open: the footer wordmark duplicates the logo at the top. Alternatives if it feels redundant: the household name, or a muted version/build label.

### Decision: one type style per role, Quicksand for titles (2026-12-29, from `/proto/type-scale`)

- Roles → presets (`app/globals.css`):
  - Section heading → `type-h2` (Quicksand 20/28, 700, balanced wrap)
  - Group label → `type-label` (Geist 14/20, 600, sentence case, `text-muted-foreground`)
  - Card/row title → `type-title` (Quicksand 16/24, 600), recipe cards and empty-state titles included
  - Body → `type-body` (Geist 14/20); also the page default (unstyled text was 16px)
  - Meta → `type-caption` (Geist 12/16, muted)
  - Metric → `type-metric` (Geist 18/24, 600, tabular)
- No in-page page titles: the header names the page (breadcrumb on desktop, title on mobile).
- `type-h3` is kept only for the sidebar wordmark. `type-micro`/`type-overline` raised to the 11px floor. Badges keep the primitive's typography (no local `text-xs`).
- Also: `font-synthesis: none`; underlines ~1.5px with 0.2em offset; 16px inputs on coarse pointers (iOS zoom); `…` instead of `...`; en dash in date ranges.
- Rejected:
  - **Geist titles** (Quicksand on sections only): consistent but less playful.
  - **Quicksand labels** and **Quicksand numbers**: Quicksand at 14px grey labels and in nutrition figures pushed the rounded face into places where it reads less clearly; body and meta stay Geist for the same reason.

### Decision: form labels are one eyebrow style (2026-12-29, from `/proto/form-type`)

- Direction: **Eyebrow**, a disciplined version of the existing caps labels, applied through the `Label` primitive so every form gets it.
- `type-overline` is the only uppercase style: Geist 11/16, 600, `0.06em` tracking, `text-muted-foreground`. It covers field labels (`Label`, `FormLabel`, the React Aria field `Label`), matrix column headers such as Hands-on and Total, and ingredient group headings. It was 800 weight with `0.1em` tracking before.
- "Optional" is the one exception: `<FormLabel optional>` adds a sentence-case, regular-weight `type-caption` marker. The accessible name stays "Brand (optional)". No label text contains "(optional)".
- Everything else in a form uses one style per role:
  - Typed values, units after controls (meals, default portions, kcal) and person names: `type-body text-foreground`. Grey units looked like placeholders.
  - Placeholders: muted, regular weight. They give examples ("e.g. Lidl, Tesco") and never repeat the label ("Enter calories" was removed).
  - Descriptions: `type-caption text-muted-foreground`.
  - Nutrition readouts: outline badges, kcal included. The rose kcal badge was 2.6:1 contrast.
  - Checkbox rows: a native `<label>`, not the eyebrow `Label`. Toggling changes colour, never weight.
- `components/ui/` was edited for this, with the user's approval: `label.tsx`, `field.tsx`, `form.tsx`, `setting-grid-field.tsx`, `searchable-select.tsx`.
- Rejected:
  - **Sentence** (14px medium dark labels): readable, but lost the app's caps voice.
  - **Playful** (Quicksand 16px labels): louder than the values, and heavy in dense grids.
  - **Ink** (eyebrow in dark text): labels competed with values.
  - **Soft** (12px, 500, "· OPTIONAL" in caps): blurred the label and the optional marker together.
  - **Rhythm** (eyebrow with regraded form spacing): not chosen; spacing stays as it is.

### Decision: the tab bar's selected tab is the sidebar's active tile (2026-12-29, from `/proto/tab-bar`)

- Direction: **Sidebar tile**. The mobile tab bar uses the desktop sidebar's active item, so selection looks the same at every width. It is no longer shown by colour alone.
- Bar: flush to the bottom, `bg-sidebar`, `border-t border-border`, tabs spaced `gap-tight p-tight`, safe-area padding below.
- Selected tab: a `rounded-md` tile with `bg-sidebar-accent` (rose-50), `text-sidebar-accent-foreground` (rose-500), `ring-1 ring-sidebar-ring` (rose-100) and `shadow-sm`. Other tabs are `text-muted-foreground`. The style comes from `data-active`, next to `aria-current="page"`.
- No press animation: the tab bar is tapped dozens of times a day.
- Known gap: rose-500 on rose-50 is about 3:1. The sidebar and `SegmentedControl` share this pairing, so a fix belongs in the colour review, for all three at once.
- Rejected:
  - **Colour only** (the old bar): rose-400 at 2.6:1, and colour as the only signal.
  - **Pill**, **Indicator**, **Filled** (round 1): did not match the app's own selection style.
  - **Segmented** (the bar as a SegmentedControl): read as a form setting, not navigation.
  - **Card dock** / **Floating dock** (a floating rounded card): liked, but it needs a new upward-shadow token and every element pinned to the bottom (bulk-actions bar, toasts) would have to clear it.

### Decision: the mobile "…" sheet is a stack of outline Buttons (2026-12-29, from `/proto/action-sheet`)

- Direction: **Outline**, built from the app's own `Button` instead of custom rows or cards.
- Sheet: the shadcn `Drawer`, unchanged, with a visible drag handle (`bg-border`). The page title appears at the top as a `type-label` muted heading, so the sheet says what it acts on.
- Actions: full-width `variant="outline"` Buttons, 44px tall on touch with normal button text, left-aligned, with 20px icons. They're buttons, not cards: no 56px row height, no Quicksand (tried and rejected). Every overflow item now has an icon, and the desktop "…" menu shows them too, links included.
- Destructive actions come after a `Separator`, in `text-destructive`, the same grouping as the desktop menu.
- Rejected:
  - **Current**: tinted sheet, text-only rows, no title.
  - **Titled list**, **Grouped cards**, **Rows** (More-page cards): more cards on screens already full of them.
  - **Menu** (the desktop dropdown on mobile): no swipe to dismiss.
  - **Dialog** (Dialog surface docked at the bottom): too heavy for 2–4 actions.
  - **Ghost** (borderless Buttons and Cancel): too little separation between actions.
  - **Grid** (two big tiles): breaks with 4+ actions, as on Groceries.

### Decision: every control is 44px on touch screens (2026-12-29)

- One control size per input type, set in the shared primitives with `pointer-coarse:` (Tailwind 4.1). Touch screens get 44px, mouse and trackpad keep 36px. It's keyed on the pointer, not the width, so an iPad gets touch sizes and a touchscreen laptop keeps desktop sizes.
- Covered: every `Button` size (default, sm, lg, icon, icon-sm, icon-lg), `Input`, `SelectTrigger`, `SearchableSelect`, `MultipleSelector`, `SegmentedControl`, `TabsList`, the checkbox chip, `SettingGridField`, date fields, search and text fields, calendar cells, sidebar menu items, and menu rows (Select, DropdownMenu, Command and hand-rolled popover rows) at a 44px minimum.
- Header chrome joins the same scale: the "…" trigger goes from 40 to 44px and sheet actions from 48 to 44px. The "+" was already 44px, so it now matches its neighbours. The tab bar stays at 56px.
- A call site that sets its own height (`h-8`, `size-9`) still gets 44px on touch, because the primitive's `pointer-coarse:` rule comes later in the CSS. To opt out, a control nested inside another control passes its own `pointer-coarse:` size (the Log extras chip's +/- use `pointer-coarse:size-10` inside a 44px chip).
- Rejected: **36px visuals with 44px invisible hit areas** (denser forms, but inputs can't take a pseudo-element hit area, so they'd stay at 36px); **shrinking the chrome to 36px** (header and sheet would be easier to mis-tap).
- Cost: dense forms get longer on phones. Create plan is about 220px longer.

### Decision: one gap and one minimum height for cards (2026-12-29)

- The gap between sibling cards is `gap-item` (8px) on every screen size, for lists and card grids alike: the planner day grid, recipe grid, recipe picker, Log slots and pool, the Meal Plan checklist, Catalog, All plans, More, the section links, Rolling meals, stored meals, log presets, the grocery meal dialog, the grocery list, Saved lists, recipe ingredients, recipe People cards and batch storage rows. No per-breakpoint gap overrides. Gaps between sections (the 24px between checklist groups) are a separate step and stay as they are.
- List cards (a bordered row with an icon or thumbnail, a title and an optional caption) are at least 56px tall (`min-h-14`), so they sit comfortably next to the 44px touch controls. Card structure, padding and borders are unchanged.
- Card and row titles use `type-title` (Quicksand), including the checklist, Log meal cards, the grocery meal dialog, supermarket layout categories, grocery list items, recipe ingredients, People cards and the nutrition preview.
- Rejected: **4px** (`gap-tight`, previously Catalog, All plans and More): bordered cards nearly touch and read as a double line. **16px** (previously the planner and recipe grids): different from the lists, and wasteful on a phone. **One grouped card with dividers** per list: the user kept separate cards.

### Decision: background saves show a spinner in the header (2026-12-29, from `/proto/save-state`)

- Direction: **Header**. `TopbarSaveStatus` sits left of the page actions in a reserved 20px slot: a spinner while saving, a check for 1.5s after. Desktop adds "Saving…" / "Saved". Pages opt in with `TopbarConfig.autosave`, and save sources report with `useReportSaving(source, saving)`.
- Wired: Meal Plan autosave, Log actions, ticking grocery items, and Saved lists edits (which previously had no feedback at all).
- Removed: the in-flow "Saving plan" / "Saving log" / "Loading log" line, which pushed the page down. Loading a Log day already pulses its content.
- Kept: list pulse while filtered results load; "Saving…" labels on explicit Save buttons.
- Rejected: **Current** (layout shift); **Reserved line** (20px always spent above the content); **Pill** (floats over content on every tick).

### Decision: on mobile the primary action docks above the tab bar (2026-12-29, from `/proto/header-actions`)

- Direction: **Split**. On mobile, a page's primary text action (filled, no icon: Save plan, Save groceries, Create/Save recipe, Create/Update ingredient) moves out of the header into `MobilePrimaryActionBar`, a full-width 44px Button above the tab bar. It sits in the shell's flow, so it never covers content. Secondary actions (Clear plan, Cancel) stay as header buttons, so the title fits.
- Desktop is unchanged: all actions stay in the header.
- Icon actions (the "+" on Meal Plan, Recipes, All plans) stay 44px icons in the header.
- Rejected: **Compact** (36px header buttons, breaking the touch size); **Primary + …** (Clear plan buried in the sheet); **Text** (rose text is too weak for Save); **Bottom bar with everything else in "…"** (Clear plan two taps away).

## 9. Next steps

1. Check the new shell on a real phone and on desktop.
2. Update DESIGN.md with the decision (pending approval).
3. Phase 4: PWA foundation plus the universal fixes above (zoom, 16px inputs, safe areas, manifest).
4. Phase 5: native feel (transitions, swipe-back, sheets for pickers).
