# Spec: Usuals chips on the Log

Status: ready for implementation. Supersedes the "Presets" section placement and row design in `log-presets-implementation-plan.md`; that plan's preset definitions, snapshots, and Manage usuals dialog behavior otherwise still apply.

Decided from the `/proto/log-presets` prototype (variant "Extras chips") and a follow-up interview.

UI name: **Usuals** (heading "Usuals", "Manage usuals", "New usual", "Usual name"). Code identifiers keep `LogPreset` / `extras`.

## Problem Statement

I log the same few things outside meals many times a day: coffee, water, supplements. Before presets I added them to every meal, which buried meal logging under repeats. The first preset version fixed the data model but displayed every preset as a full-width row with its ingredient list and a large stepper. Six presets took more height than the whole Log section, pulling attention away from the Log's main job: recording meals.

I log extras on my phone, right after making the drink, so the control has to be reachable with little or no scrolling and has to respond instantly to a tap.

## Solution

A compact **Usuals** section directly under the daily nutrition card, above the meals. Each preset is a small chip: name, then minus, count, plus. A single sliders icon at the start of the row opens a menu where I choose which presets appear as chips, plus a "Manage usuals" entry for creating and editing preset definitions.

- Chips stay visible at 0. Only deselecting a preset in the sliders menu removes its chip.
- The selection is remembered per person and carried forward day to day: each new day starts with the previous day's selection, and counts start at 0.
- Deselecting never deletes data. A hidden preset's count is kept but stops counting toward that day; reselecting brings the chip back with its count, and the totals return.
- Tapping plus or minus updates the count and the daily totals immediately, without waiting for the server.

## User Stories

1. As a person logging intake, I want my extras directly under the daily nutrition card, so that I can log a coffee on my phone without scrolling past the meals.
2. As a person logging intake, I want each extra shown as a compact chip, so that several presets fit on one or two lines.
3. As a person logging intake, I want to tap plus once to log one more of a preset, so that logging a drink takes a single tap.
4. As a person logging intake, I want to tap minus to undo an accidental plus, so that mistakes are easy to correct.
5. As a person logging intake, I want minus disabled at 0, so that counts can never go negative.
6. As a person logging intake, I want the count between minus and plus, so that the chip reads like the app's other quantity controls.
7. As a person logging intake, I want the count to update the instant I tap, so that the app feels immediate on poor kitchen Wi-Fi.
8. As a person logging intake, I want three fast taps on plus to result in exactly 3, so that rapid logging never loses or rejects a tap.
9. As a person logging intake, I want a failed save to put the count back to the correct value and tell me, so that I never believe something was logged when it wasn't.
10. As a person logging intake, I want the daily nutrition totals to update as soon as I change a count, so that I see the effect of what I logged.
11. As a person logging intake, I want every chip to show its count, including 0, so that every chip has the same shape and I can see what I haven't had.
12. As a person logging intake, I want to hover a chip's name to see the full name and its ingredients, so that long names and contents are available without taking space.
13. As a person logging intake, I want long preset names truncated with an ellipsis, so that one long name doesn't break the row.
14. As a person logging intake, I want a sliders icon at the start of the Usuals row, so that it never moves when chips appear or disappear.
15. As a person logging intake, I want the sliders menu to list every preset with a check on the ones shown, so that I can choose which extras appear.
16. As a person logging intake, I want deselecting a preset to hide its chip immediately, so that the menu does what it says.
17. As a person logging intake, I want deselecting a preset to keep its count for that day, so that a misclick never erases logged intake.
18. As a person logging intake, I want a hidden preset's count excluded from that day's totals, so that the totals match what I see.
19. As a person logging intake, I want reselecting a preset to restore its chip with the kept count, so that undoing a misclick puts everything back.
20. As a person logging intake, I want each day to start with the previous day's selection, so that I don't have to set up my extras every morning.
21. As a person logging intake, I want every day to start with counts at 0, so that each day records only that day's intake.
22. As a person logging intake, I want changing today's selection to leave earlier days unchanged, so that past logs stay as they were.
23. As a household member, I want my own extras selection, so that switching the person selector shows that person's chips.
24. As the person logging for the household, I want each person's selection remembered separately, so that switching between people doesn't reset anyone's chips.
25. As a person reviewing a past day, I want that day's chips and counts as they were, so that history is accurate.
26. As a person managing presets, I want a "Manage usuals" entry at the end of the sliders menu, so that creating and editing presets stays next to choosing them.
27. As a person managing presets, I want the Manage usuals dialog to match the app's other list dialogs, so that it feels part of the product.
28. As a person managing presets, I want ingredient summaries separated by middots, so that they read the same way as other compact lists in the app.
29. As a person managing presets, I want edit and delete actions revealed on row hover on desktop and always visible on mobile, so that the list is calm but still usable on touch.
30. As a person managing presets, I want deleting a preset to remove its chip and today's count from today's totals while leaving past days unchanged, so that today's totals always match the visible chips and history stays accurate.
31. As a person on the Log's top-bar menu, I want the entry named "Manage usuals", so that it matches the sliders menu and the dialog title.
32. As a keyboard or screen-reader user, I want every chip button and the sliders icon labeled, so that I know what each control does.
33. As a person who has never made a preset, I want an empty state that explains what presets are for, so that I know how to start.

## Implementation Decisions

### Placement and layout

- Usuals is its own section with the same heading style as "Log" and "Planned meals", placed directly under the daily nutrition card and above the planned-meals and Log columns, at every breakpoint.
- The row is a wrapping flex row: the sliders icon button first, then one chip per shown preset, in alphabetical order.
- The section replaces the current full-width Presets list on the Log day view. The current list's component is removed rather than kept as an alternative.

### Chip

- A chip is a bordered container that copies the outline Button surface (sidebar background, extra-small shadow, secondary foreground text, medium weight, the standard 36px control height), so chips, the sliders button, and the toolbar controls read as one family.
- Content order is name, minus, count, plus, matching the read-only mode of the existing quantity stepper.
- Minus and plus are ghost small icon Buttons whose hover uses the muted surface, not the pink accent.
- The count is plain tabular text, not a Badge, and announces politely when it changes.
- The name truncates after a fixed maximum width; its hover title is the full name followed by the ingredient summary.
- No new shared component is introduced for the chip; it is composed inline from existing primitives inside the Log extras section. Prototype markup (decision-rich part only):

```tsx
// From the prototype: chip surface mirrors Button variant="outline".
<div className="flex h-9 items-center gap-1 rounded-md border border-border bg-sidebar pl-3 pr-0.5 text-sm font-medium text-secondary-foreground shadow-xs">
  <span className="mr-1 max-w-48 truncate" title={`${name} — ${ingredients}`}>{name}</span>
  <Button variant="ghost" size="icon-sm" className="hover:bg-muted hover:text-foreground" aria-label={`Remove one ${name}`} disabled={count === 0}><Minus /></Button>
  <span className="type-body min-w-6 text-center tabular-nums text-foreground" aria-live="polite">{count}</span>
  <Button variant="ghost" size="icon-sm" className="hover:bg-muted hover:text-foreground" aria-label={`Add one ${name}`}><Plus /></Button>
</div>
```

### Sliders menu

- Trigger: an icon-only outline Button with the sliders icon, labeled "Choose usuals".
- Content follows the existing cooking-audience popover and family-member checklist pattern: compact padded popover, text-sm rows, a trailing check on shown presets, a light accent tint on shown rows, rows as toggle buttons with a pressed state.
- No heading inside the menu. A divider separates the preset rows from a final "Manage usuals" row with the same row style and no icon.
- Toggling a row changes only the selection; it never writes a count.

### Selection model (per person, per day, carried forward)

- New persisted concept: an **extras selection**, owned by a household member and a calendar date, holding the set of preset IDs shown that day.
- A row is written only when someone changes the selection on a date. The **effective selection** for a member on a date is the row for that date, or else the member's latest row before that date.
- A member with no rows at all sees every active preset selected.
- Changing a past date's selection writes a row for that date. Later dates that never had their own change inherit it. This is accepted, because only explicit changes are stored.
- Deleting a preset removes its chip immediately, including today, and today's count for it stops counting toward today's totals (same rule as hiding: only visible chips count). Deleted presets are dropped when today's and later effective selections are resolved; past days keep their own selection, so their logged counts are unchanged.
- The selection is independent of which Log the counts belong to, so it behaves the same for the primary journal and plan-backed logs.
- A newly created preset is added to the current member's selection for the viewed date, so creating one makes it visible immediately.

Domain shape from the prototype and interview:

```ts
type ExtrasSelection = { familyMemberId: string; dateKey: string; presetIds: string[] };

/** Latest selection on or before dateKey; all active presets when none exists. */
resolveEffectiveSelection(selections, activePresets, familyMemberId, dateKey): Set<string>;

/** A consumption counts toward a day only when its preset is in that day's effective selection. */
countedConsumptions(consumptions, effectiveSelection): LogPresetConsumptionData[];
```

### Hidden counts

- Hiding is derived and never stored on the count. A preset consumption is included in daily, period-summary, and print totals only when its preset is in that date's effective selection.
- Deselecting and reselecting never touch consumption rows, so the kept count reappears unchanged.

### Counting writes

- Replace the versioned "set count to N" write for chips with an atomic step write: +1 or −1 for a member, date, and preset. The server applies it in one statement, never goes below 0, and returns the resulting count.
- The client applies each tap optimistically to both the chip and the totals, tracks pending steps per chip, and reconciles with the server's returned count once nothing is pending. If a step fails, it reverts that step and shows an error toast.
- Day-row creation is not required before a count is written. This keeps the earlier primary-journal fix, where the journal creates day rows lazily.
- A step on a preset that was edited since its last count writes to the preset's current revision, and the existing snapshot rules still apply. The chip shows the sum across that day's revisions, and minus removes from the current revision first.

### Manage usuals dialog

- Renamed from "Edit presets" everywhere: the dialog title, the sliders menu entry, and the Log top-bar menu entry.
- Restyled to match the existing scrollable dialogs and the Catalog ingredient rows. Ingredient summaries use middots. Delete keeps its confirmation, with the copy changed to "Today's count will be removed; past days stay unchanged."
- These changes are already captured in the prototype's forked dialog and are ported back onto the production dialog rather than rebuilt.

### Schema

- Add one table for extras selections, unique on member and date, cascading on member deletion. It holds the preset ID set, and indexes member and date for the latest-on-or-before lookup.
- Retire the consumption `version` column from the chip write path. Removing the column is optional and can follow later.

## Testing Decisions

- A good test drives the public behavior of a module with realistic inputs and asserts outputs a user would notice: which chips show, what each counts, the day's totals, and what a write returns. Tests must not assert on Tailwind or design-system classes. Use roles, labels, text, and `data-*` attributes.
- **Seam 1, primary: the log preset domain module.** Pure Vitest tests for effective-selection resolution: same day, carried forward, no rows, past-date change, and deleted presets. Also for counted consumptions (hidden excluded, reselected restored), and for chip display rows summed across revisions. Prior art: the existing presets domain tests.
- **Seam 2: log preset server actions.** Vitest tests for saving a selection for a member and date, ownership checks, and the atomic step write (clamped at 0, concurrent steps all applied, current revision chosen). Prior art: the existing preset action tests, using the same mocked data layer.
- **Seam 3: the Usuals section component.** A co-located Vitest and Testing Library test covering optimistic updates on rapid taps, rollback and toast on a failed step, the sliders menu only changing the selection, chips at 0 staying visible, and accessible labels. Prior art: the current presets list and dialog component tests, which this replaces.
- No new Playwright coverage is required. The existing Log view tests must keep passing.

## Out of Scope

- Reordering chips (drag, pinning, most-used ordering). Order stays alphabetical.
- A special design for older-revision counts beyond summing them into the chip.
- Undo toasts for selection changes. Hiding is already non-destructive.
- Categories, goals, reminders, scheduling, or automatic daily counts.
- Haptics or press animation beyond the existing button primitives.
- Changes to meal logging, planned meals, groceries, or recipes.

## Further Notes

- Success check, a week after release: in the last 7 days, no drinks were added inside meals, and extras were logged on at least 6 days. Failure looks like drinks typed back into meals, or chips at 0 on days with known coffee.
- The prototype route `/proto/log-presets` and its forked dialog are throwaway. Delete them in the implementation PR after porting the dialog changes.
- DESIGN.md should gain a Usuals entry once implemented: placement, chip anatomy, selection carry-forward, and hidden-not-deleted. Ask before editing it, per project rules.
