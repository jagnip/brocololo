# Component Contracts

Part 2 catalogs the approved existing 45 modules in `components/ui/`. It does not redesign them, change runtime props, enable lint rules, or claim their current callers all conform. `DESIGN.md` remains the token and product-rule authority. `CONVENTIONS.md` is referenced by project instructions but is absent; no rules were invented to replace it.

## Load Path

```ts
import { componentMetadata } from "../design-system/index";
import type { ComponentMeta } from "../design-system/types";
```

The exported `componentMetadata: ComponentMeta[]` is an explicit, statically importable array. Its graph imports only metadata, `policy.ts`, and erased local types. It never imports React, UI modules, browser code, databases or external runtime libraries. Each `design-system/<module>.meta.ts` exports one object using `satisfies ComponentMeta`. Keep metadata outside the immutable `components/ui/` folder.

## Exact Schema

The authoritative TypeScript definition is `design-system/types.ts`:

| Field | Shape | Meaning |
| --- | --- | --- |
| `component` | `string` | Primary component name for the module. |
| `source` | `string` | Repository-relative UI module path, including `.tsx`. |
| `exports` | `string[]` | All public JSX components in that module, including compound parts. For a default export, this uses its canonical component name. |
| `aliases` | `string[]` | Discovery names, including component export names. Not additional JS exports or automatic import rewrites. |
| `nonComponentExports?` | `string[]` | Public types, hooks, variant functions and helpers. Never treat them as JSX contracts. |
| `defaultExport?` | `string` | Canonical name exported as `default`; currently `MultipleSelector`. |
| `variants?` | `Record<string, string[]>` | Existing finite public API values keyed by `ExportName.propName`; booleans are serialized as `"true"`/`"false"`. Not a replacement for upstream prop types. |
| `status` | `"documented" \| "unresolved"` | Whether a module has an established product contract. Skip enforcement for an unresolved module. |
| `unresolved?` | `string[]` | Each entry is explicitly unresolved and not enforced. A documented module can have unresolved subcases. Do not turn these notes into diagnostics or inferred permissions. |
| `whenToUse` | `string[]` | Existing jobs and approved composition guidance. |
| `whenNotToUse` | `{ when: string; why: string; instead: string }[]` | Only existing approved prohibitions. An empty list means no extra prohibition was established. |
| `limits?` | `{ maxLabelChars?: number; maxPerView?: { prop: string; value: string; max: number } }` | Optional supported limit kinds. No Part 2 object sets limits; none were approved. |
| `example` | `string` | Verbatim excerpt from `exampleSource`, interpreted in that file's context, not a fabricated standalone demo. |
| `exampleSource` | `string` | Actual repository-relative source path. |
| `exampleKind` | `"usage" \| "implementation"` | Distinguishes real call sites from internal composition examples for unused APIs. |
| `allowedClasses` | `string[]` | Anchored regex source strings matched against one complete Tailwind utility token. |
| `allowedStyles` | `string[]` | Exact React inline style property names, not regexes. Values still follow token rules. |
| `contracts?` | `Record<string, StyleContract>` | Per-export replacement of the module's class/style contract. |
| `exceptions?` | `(StyleContract & { source: string; exports: string[]; reason: string })[]` | Additive permissions only for the named caller path and exports. No global exception inferred from a local example. |

`StyleContract` is exactly `{ allowedClasses: string[]; allowedStyles: string[] }`. `PolicyStatus` is the same two-value status union. No `replaces` list is approved or supplied: do not infer raw-element bans from aliases, implementation markup or primitive names.

## Resolution Rules

1. Resolve the import's actual module before matching JSX. Normalize relative and `@/` paths to the repository-relative `source`; match the exported symbol, accounting for local import aliases and namespace imports.
2. For a default import from `ui/multiselect`, resolve `defaultExport` to `MultipleSelector`. Do not assume a named `MultipleSelector` export exists at runtime.
3. Use `(source, export)` as the identity. `ui/field` and `ui/label` both export `Label`; `ui/textfield` and `ui/input` both export `Input`; `ui/field` and `ui/form` both export `FormDescription`.
4. Begin with the module contract, replace it with `contracts[export]` if present, then add only matching source/export exceptions. Unknown or dynamic classes, spreads, style functions and render-prop branches require analysis; do not silently mark them passing or invent policy.
5. Match regexes against the complete utility. Supported responsive variants are encoded in the regex. Do not strip arbitrary descendant/state selectors and accidentally allow styling a child control through a layout exception.
6. Skip `components/ui/` implementation internals. A React Aria `Button`, external `sonner` toast, Radix primitive or cmdk import is not this catalog's `Button`/`Toaster` contract merely because the identifier matches.
7. Skip unresolved modules and unresolved subcases. A source-verified example can demonstrate existing behavior without approving all styling in its surrounding file. Record uncertain cases for review rather than emitting an enforceable rule.

## Caller Styling

The shared `layoutOnly` policy in `design-system/policy.ts` permits existing-scale geometry and arrangement: margins, widths/heights, flex/grid structure and alignment, gaps, positioning, overflow and responsive visibility. It deliberately does not grant palette, typography, border, radius, shadow, padding or state/descendant restyling. Geometry tokens do not authorize arbitrary values; inline style keys are not permission to add raw color/font/spacing values. Prefer the existing size and variant APIs for controls.

The regex grammar describes the existing Tailwind scale and named tokens, not new product limits. Missing or calculated layout forms are unresolved until the validator can identify their token-backed purpose; they are not automatic violations merely because a conservative regex cannot prove them safe.

Approved exceptions and boundaries:

| Case | Contract |
| --- | --- |
| Card body composition | Card, CardHeader, CardContent and CardFooter can use existing-scale padding and named card spacing. CardTitle, CardDescription and CardAction retain layout-only defaults. |
| Recipe image Card | `recipe-card-body.tsx` keeps `card-interactive` and its existing cursor; body/header spacing is composition, not a new Card variant. |
| People Card | `recipe-page/people-section.tsx` keeps the existing flat `rounded-md`, `p-4`, shadow-free Card and muted hover/focus-within surface. These permissions are source-scoped. |
| Badge details | Preserve `tabular-nums`, muted details, semantic variants, semantic icon/dot children and shared badge typography. Child icon/dot semantics are not permission to recolor the Badge shell. |
| Planner batch suffix | Only its nested secondary storage suffix may use regular weight. The scheduled position and Badge root remain semibold; do not allow `font-normal` on all badges. |
| Numeric Input | Tabular nutrition values are permitted; reuse QuantityStepper or existing numeric wrappers instead of copying their internal input restyling. |
| Skeleton shape | Existing token radius utilities can shape loading placeholders; this does not permit restyling real controls. |
| Empty date segments | The existing WeekPicker may hide its unstyled DateInput segments behind the empty placeholder; the exception is source-scoped. |
| Button with Link | `Button asChild` wrapping `Link` is valid navigation composition, demonstrated by the Button metadata example. Never report navigation misuse for it. |
| Native table | No Table primitive exists. Accessible native table markup is valid. Do not invent a replacement requirement. |
| Native checkbox label | A native label wrapping Checkbox and its body text is approved, including SettingGridCheckbox. Never flag it as bypassing the Label primitive. |

Other observed restyles are not automatically approved exceptions. For example, ViewTabs owns a header-specific underline composition, and Sidebar/complete picker primitives style their internals. Reuse those complete compositions. Generalizing their selectors to every caller would weaken the layout-only boundary.

## EmptyState

`components/empty-state.tsx` is a product composition (not one of the 43 primitive modules, so it has no `design-system/*.meta.ts`). It composes `Button` and takes `size: "page" | "section" | "inline"`, a grey Lucide `icon`, `title`, a one-sentence `description`, an optional `action` node and `grid` to span a grid. It has no `className` or `style` passthrough. The root is `role="status"` and exposes `data-size`. Kinds, titles and actions: see [patterns](design-system-patterns.md#empty-states).

Enforcement: `ds/empty-state` flags `border-dashed` combined with an empty-state vertical padding token (read from DESIGN.md's `--spacing-empty*-y`) outside `components/empty-state.tsx`; `ds/no-type-h1` flags `type-h1`. Both name the fix.

| When not to use | Why | Instead |
| --- | --- | --- |
| Slot placeholders and drop targets (empty planner or log slots, "Drag to add") | A separate, already-consistent pattern | Keep the size-7 circle with Plus |
| An absent value on a filled record (no note, no adjustments) | Not an empty collection | Muted `type-body` text |
| Combobox or Command no-results | The primitive owns its empty slot | The primitive's empty label, worded "No {things} found" |
| Print summaries | Print output is not an interactive surface | Plain text |

## Module Index

`components/task-panel.tsx` is the shared responsive task-panel composition, built from Drawer and Sheet; it is not a primitive module and is not part of the primitive metadata array.

Every compound export and public variant is enumerated in its metadata; the primary names below are entry points, not an incomplete JSX allowlist.

| Module / Metadata Stem | Primary / Related Exports | Existing Job |
| --- | --- | --- |
| `button` | Button; buttonVariants helper | Actions and approved Link composition. |
| `button-group` | ButtonGroup, ButtonGroupText; buttonGroupVariants helper | Joined outline Buttons (SegmentedControl, Usuals chips). |
| `field-trigger` | FieldTrigger; fieldTriggerClassName helper | Popover Choice-field trigger (DatePicker, SearchableSelect, Log person/date). |
| `badge` | Badge; badgeVariants helper | Semantic labels and outline nutrition. |
| `input` | Input; inputVariants helper | Native text and number controls. |
| `card` | Card, Header, Content, Footer, Title, Description, Action | Composed bordered surfaces. |
| `select` | Select and trigger/value/content/item/group/label/scroll/separator parts | Fixed-option single choice. |
| `searchable-select` | SearchableSelect | Search, single choice, optional creation/link. |
| `searchable-select-with-action` | SearchableSelectWithAction | Fused selector and named trailing action. |
| `multiselect` | MultipleSelector (default) | Multiple selections with chips. |
| `command` | Command and dialog/input/list/empty/group/item/shortcut/separator parts | Existing cmdk composition. |
| `checkbox` | Checkbox, CheckboxWithLabel | Completion, selection, existing chip wrapper. |
| `switch` | Switch | Boolean settings. |
| `segmented-control` | SegmentedControl | Joined exclusive choices. |
| `segmented-filter-button` | SegmentedFilterButton, SegmentedFilterGroup | Separated selection chips. |
| `quantity-stepper` | QuantityStepper | Editable/display quantities. |
| `label` | Label | Native-control eyebrow label/guidance. |
| `form` | Form, FormField, FormItem, FormLabel, FormControl, FormDescription, FormMessage | RHF association and validation. |
| `field` | Label, FieldGroup, FieldError, FormDescription | React Aria field composition. |
| `setting-grid-field` | SettingGridField, Row, Number, Checkbox, Switch | Compact settings compositions. |
| `textarea` | Textarea | Native multiline form text. |
| `textfield` | TextField, Input, TextArea, JollyTextField | Available React Aria text API; product choice unresolved. |
| `searchfield` | SearchField, Group, Input, Clear, JollySearchField | Existing search composition. |
| `calendar-rac` | Calendar, RangeCalendar | Single/range calendar grids. |
| `datefield-rac` | DateField, TimeField, DateInput, DateSegment | Segmented date/time inputs. |
| `date-picker-rac` | DatePicker | Existing single ISO-date picker. |
| `sidebar` | Sidebar and provider/navigation/layout parts | Current shared desktop navigation. |
| `breadcrumb` | Breadcrumb and list/item/link/page/separator/ellipsis parts | Semantic breadcrumb building blocks. |
| `breadcrumbs` | Breadcrumbs | Item-array trail and query preservation. |
| `breadcrumb-select` | BreadcrumbSelect | Existing breadcrumb plan switching. |
| `navigation-menu` | NavigationMenu and parts | Available API; no product caller, unresolved. |
| `tabs` | Tabs, TabsList, TabsTrigger, TabsContent | Peer views and existing panel tabs. |
| `collapsible` | Collapsible, Trigger, Content | Inline disclosure. |
| `dropdown-menu` | DropdownMenu and item/radio/checkbox/submenu parts | Existing action menus. |
| `dialog` | Dialog and content/header/footer/title/description/close/trigger/portal/overlay parts | Existing modal editing flows. |
| `alert-dialog` | AlertDialog and confirmation parts | Confirmation-only tasks. |
| `sheet` | Sheet and edge-content parts | Existing sidebar and mobile editor compositions. |
| `drawer` | Drawer and content parts | Existing swipe-dismiss overflow. |
| `popover` | Popover and anchor/trigger/content/header/title/description parts | Existing anchored panels/pickers. |
| `tooltip` | Tooltip, Provider, Trigger, Content | Hover help and touch toggletips. |
| `avatar` | Avatar, Image, Fallback, Badge, Group, GroupCount | Identity and grouped audience. |
| `separator` | Separator | Group divider. |
| `skeleton` | Skeleton | Initial placeholders. |
| `alert` | Alert, AlertTitle, AlertDescription | Inline information/errors. |
| `sonner` | Toaster | Existing themed toast host. |

No new numeric label/action/option limits, raw-element bans, replacement taxonomy or runtime dependencies were added.

## Verification

`npx vitest run design-system/index.test.ts --project unit` checks module/sidecar parity, public-export coverage from the TypeScript AST (including default exports), shape, source/exception paths, compilable anchored regexes, verbatim example evidence and dependency isolation. It also checks representative layout permissions and protected exceptions. This is metadata validation, not application restyle enforcement, browser accessibility certification or a fresh-agent drift test.

Run the mandatory repository checks after editing: `npm run lint-dev && npm run typecheck`. Parts 3 and 4 must consume these contracts and unresolved boundaries without inventing additional rules.
