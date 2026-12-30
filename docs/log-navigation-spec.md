# Spec: Log person and day navigation

## Problem Statement

On the Log, everything below the header (breadcrumb + Day/Summary tabs) feels chaotic and doesn't follow the design system.

- **People are tabs.** Small households (up to 4) choose a person from a segmented control, which treats household members as a fixed set of views. Households can grow to 100 members, and from 5 people the control silently turns into a dropdown. The control changes shape with household size, and long names squeeze the tabs.
- **Two day pickers.** Day view has a calendar button and a 7-day week strip, and both choose a day. It's unclear which one to use.
- **Not design-system controls.** The calendar button restyles a Button to look like a Select. The week strip's day buttons are hand-styled instead of composed from primitives.
- **A third control in Summary.** Summary uses yet another range picker, with Print squeezed beside it on phones.
- **Things move.** Labels change length while stepping ("Today" vs "Sat 9 Jan"), so the controls beside them shift and repeated taps miss.

## Solution

One navigation row under the header, composed only from existing design-system primitives. Its shape depends on screen width.

- **Phones (below 768px): Toolbar.**
  - A person dropdown with avatars on the left.
  - On the right, `‹ date ›` in Day view or `‹ range ›` in Summary. The date or range opens a calendar, which has a Today button.
- **Desktop (from 768px): Context.**
  - One button that says whose log and when: "Jagoda · Wed 30 Dec" (Summary: "Jagoda · 24 – 30 Dec"). It opens one panel with a searchable person list beside the calendar.
  - ‹ › arrows sit next to it, then a Today button when another day is selected.

Every selector has a fixed width, so the arrows never move while stepping or switching between Day and Summary. The header, breadcrumb and Day/Summary tabs stay as they are. Print / Save PDF moves into the header actions.

## User Stories

1. As a person logging intake, I want to choose whose log I'm viewing from a list that works for any household size, so that the control doesn't change shape as the household grows.
2. As a person logging intake, I want the person control to look the same for 2 or 100 people, so that I always know where to find it.
3. As a person logging intake, I want to step to the previous or next day with one tap, so that catching up on yesterday is quick.
4. As a person logging intake, I want one way to choose a day, so that I'm never unsure which picker to use.
5. As a person logging intake, I want to jump to any date with a calendar, so that I can review an older day without tapping back day by day.
6. As a person logging intake, I want a Today button whenever I'm on another day, so that I can get back in one tap.
7. As a person logging intake, I want the Today button hidden when I'm already on today, so that it doesn't take space for nothing.
8. As a person logging intake, I want the arrows to stay in exactly the same place while I step through days, so that I can tap repeatedly without re-aiming.
9. As a person logging intake, I want the Today button to appear without moving the arrows, so that my next tap still lands on the arrow.
10. As a person logging intake, I want the controls to stay in place when I switch between Day and Summary, so that the page doesn't jump.
11. As a person logging intake, I want the date to read "Today" when today is selected, so that I know where I am at a glance.
12. As a person logging intake, I want other days written as weekday, day and month ("Mon 29 Dec"), so that dates are short and unambiguous.
13. As a person logging intake, I want the year shown for dates outside the current year, so that 29 Dec 2025 isn't mistaken for 29 Dec 2026.
14. As a person logging intake, I want the calendar weeks to start on Monday, so that they match how the Log groups weeks.
15. As a person logging intake, I want to step into future days as I can today, so that nothing I rely on is taken away.
16. As a person logging intake, I want rapid taps on the arrows to land on the last day I tapped to, so that fast stepping isn't blocked while a day loads.
17. As a person logging intake, I want the page to keep pulsing while the next day loads, so that I know it's working.
18. As a person reviewing intake, I want the Summary arrows to move by the length of my range, so that I can page through back-to-back weeks or months.
19. As a person reviewing intake, I want a one-day range shown as a single date ("30 Dec"), so that the label doesn't read "30 – 30 Dec".
20. As a person reviewing intake, I want a clear message when I choose more than 92 days, so that my range isn't silently replaced with the last 7 days.
21. As a person reviewing intake, I want my previous range kept when I choose too many days, so that I don't lose my place.
22. As a person reviewing intake, I want Print / Save PDF in the header, so that the navigation row has room on my phone.
23. As a person reviewing intake, I want Print disabled while the report loads or when it has no days, as today, so that I never print an empty or stale report.
24. As a desktop user, I want to change person and date from one panel, so that the screen stays quiet.
25. As a desktop user, I want the panel to close when I pick a person, so that I see their log straight away.
26. As a desktop user, I want the panel to close when I pick a date or range, so that I see the result straight away.
27. As a desktop user in a large household, I want a search box in the person list, so that I can find someone without scrolling through everyone.
28. As a desktop user in a small household, I want no search box, so that a short list stays simple.
29. As a desktop user, I want search to ignore accents in any language, so that "wisn" finds Wiśniewski, "sofia" finds Sofía and "zolk" finds Żółkiewski.
30. As a desktop user, I want search to match the start of a word, so that "ola" finds Ola, not Bartholomew.
31. As a desktop user, I want a clear "No one by that name" when search finds nobody, so that I know to change the query.
32. As a tablet user, I want opening the panel not to pop up the keyboard, so that it doesn't cover the calendar.
33. As a desktop user, I want the person list to fill the height of the calendar and scroll, so that the panel has no empty space below the calendar.
34. As a desktop user on a short window, I want the panel to scroll instead of running off screen, so that every date and Today stay reachable.
35. As a desktop user, I want the person + date button narrow but wide enough for typical names, so that the row stays compact.
36. As a person with a long name, I want the date always readable and my name shortened with "…", so that I never lose track of the day.
37. As a person with a long name, I want to see my full name on hover and hear it with a screen reader, so that shortening never hides who is selected.
38. As a household member without a name, I want to appear as "You" (myself) or "Family member N" (others), so that I'm never a blank row.
39. As a household member, I want initials that stay distinct across the household and handle emoji and non-Latin names, so that avatars identify people correctly.
40. As a screen-reader user, I want the current person announced in the list, so that I don't rely on a check icon.
41. As a screen-reader user, I want the person + date button to announce both who and when, so that I know the context before opening it.
42. As a screen-reader user, I want arrows labelled "Previous day" / "Next day" (or "period" in Summary), so that I know what they do.
43. As a person using large text, I want the arrows to wrap below the button instead of overlapping it, so that everything stays readable and tappable.
44. As a person in a single-person household, I want no person control at all, so that the row shows only the date.
45. As someone with a saved Log link, I want it to keep opening the same person, day, view and range, so that bookmarks don't break.

## Implementation Decisions

### Scope

- Only the date-based Log (Day/Summary). The older plan-owned logs and their header controls stay unchanged.
- The URL contract is unchanged: person, day, view, and Summary range start and end. Person and day changes keep going through the Log's existing navigation, including its pending-content pulse.

### Modules

- **New: `LogNavigationControls`.** One deep module that owns the person + day/range navigation for both layouts.
  - Inputs: view (Day/Summary), household members in household order, current person, selected day, Summary range, today.
  - Outputs: person-change, day-change and range-change callbacks.
  - It hides layout, labels, search, stepping and the 92-day check behind that interface.
  - It composes `Select`, `Popover`, `Calendar`, `RangeCalendar`, `Command`, `Avatar`, `Button` and `Separator`, with no changes to the immutable primitives.
- **Modified: `LogDayViewController`.** Renders `LogNavigationControls` in place of `LogDayPersonToolbarControls` for the date-based Log, and registers Print as a header action in Summary.
- **Removed once unused:** `LogWeekStrip`, `LogDayDatePicker`, the date-based branch of `LogDayPersonToolbarControls`, and the Summary range picker on this page, together with their tests.
- **Moved:** the household initials helper moves from the rolling-meals ledger into the shared library, so both the ledger and the Log navigation use it. It already segments graphemes (emoji-safe) and widens initials when first letters clash.

### Layout switching

- Both layouts render, and CSS shows Toolbar below 768px and Context from 768px. 768px is where the app shell switches to the desktop sidebar.
- There's no JavaScript media query, so there's no first-load flash. Each layout wrapper carries a stable data attribute (`toolbar` / `context`) for tests.

### Phones: Toolbar

- **Row layout:** the person dropdown (not clearable, avatar + name) takes the remaining width and truncates. On the right: ‹ · date or range button · ›.
- **Fixed widths:** the date and range buttons are 8rem wide, 10rem from 640px. The calendar icon shows from 640px. The stepper is right-aligned, so it never moves.
- **Labels:** "Today, 30 Dec" for today, otherwise "Mon 29 Dec". Summary: "24 – 30 Dec". When a range label with years doesn't fit, drop the years before falling back to "…".
- **Today:**
  - A Today button sits at the bottom of the date calendar, disabled on today.
  - From 640px, a Today button also shows in the row, before the stepper, when another day is selected.
- **Single-person household:** no person dropdown.

### Desktop: Context

- **Row:** Context button · ‹ · › · Today. Today shows in Day view when another day is selected, and comes after the arrows so it never moves them.
- **Context button:** a fixed 240px in Day and Summary. Contents: avatar · name (truncates) · "· date" (never truncates) · chevron.
  - Day label: "Today" or "Mon 29 Dec". Summary: "24 – 30 Dec".
  - 240px was chosen for headroom: at 224px, 6-letter names (Jagoda, Nelson) already fit beside every Day and Summary label.
- **Panel:**
  - **Left column (households over 1):** a "Person" list in household order. Each row shows avatar, name and a check on the current person, plus hidden text announcing it as current. Long names truncate and show the full name on hover.
  - **Right column:** the day calendar with a Today button below it, or the range calendar in Summary.
  - **Height:** the calendar column sets the panel height. The person list fills that height and scrolls. The panel never exceeds the available viewport height and scrolls if it would.
  - **Closing:** picking a person closes the panel and switches person. Picking a date or range closes it and navigates.
- **Search:**
  - Shown from 7 household members, with the placeholder "e.g. Nelson".
  - Matching is accent-insensitive for any language: decompose and strip combining marks, then fold letters that don't decompose (ł, ø, đ, ß, æ, œ, ı) to their base letters.
  - A query matches the start of any word in the name, never member IDs.
  - Empty result: "No one by that name".
- **Touch screens:** on coarse pointers, opening the panel doesn't move focus into the search box, so the keyboard stays down.

### Shared behaviour

- **Calendars:** all of them use the en-GB locale, so weeks start on Monday in every browser.
- **Years:** day and range labels include the year when it isn't the current year ("Mon 29 Dec 2025", "21 Dec 2025 – 4 Jan 2026"). A one-day range shows one date.
- **Stepping:**
  - Day: ‹ › move one day, with no limit in either direction.
  - Summary: ‹ › move by the range length.
  - Arrows stay enabled while loading, and the last navigation wins.
- **92-day cap:** a chosen range longer than the Log's 92-day maximum keeps the previous range and shows the error toast "Choose up to 92 days". No navigation happens.
- **Names:** an empty name displays as "You" for the self member and "Family member N" for others, matching the existing person picker. This applies everywhere a name appears, including accessible labels.
- **Large text:** the row wraps. Selector widths are rem-based, so at 200% text the arrows move to the next line instead of overlapping.
- **Logged-day dots:** dropped for now. The calendar doesn't show which days have intake.
- **Accessible names:**
  - Context button: "{name}, {when}. Change person or date".
  - Phone date button: "Log day: {long date}. Choose a date".
  - Range button: "Summary range: {range}. Choose dates".
  - Arrows: "Previous day" / "Next day", or "Previous period" / "Next period".

### Header

- The header keeps the Log breadcrumb, the Day/Summary tabs and the background-save status.
- In Summary it adds a Print / Save PDF icon action (outline), with the existing disabled rule: content pending, a log action pending, or no report days. The inline Print button is removed.

### Design system docs

- **DESIGN.md:** the Log navigation rules above go into the Layout section, and the component index names `LogNavigationControls` in place of `LogDayPersonToolbarControls`.
- **Product pattern catalog:** the Date picking and Exclusive choice rows that cite the removed Log components get updated.

## Testing Decisions

- **What makes a good test here:** drive the Log the way a person does and assert what they get.
  - Inputs: clicking arrows, picking a person, typing in search, choosing dates.
  - Outputs: the URL the Log navigates to, the header actions it registers, the toast it shows, and the labels and accessible names on screen.
  - Don't assert on class names, widths or internal state.
- **One seam: the Log controller.** All behaviour is tested by rendering `LogDayViewController` in date-based mode, as its existing test does, with the router, header context and toasts faked. `LogNavigationControls` gets no separate test file.
- **Covered through that seam:**
  - Person change from the dropdown and the panel → person in the URL. Empty names render "You" / "Family member N".
  - ‹ › → URL day ± 1. In Summary → range shifted by its length.
  - Today: appears only on another day, and navigates to today.
  - Labels: "Today", the year outside the current year, a single date for a one-day range.
  - Search: appears only from 7 people. Accent-insensitive ("wisn", "zolk", "sofia"), word-start only ("ola" doesn't match Bartholomew), with an empty state.
  - Over 92 days: no navigation, error toast shown.
  - Print: registered as a header action in Summary, with the disabled rule.
  - The current person is announced as current.
  - Queries scope to one layout by its data attribute, since jsdom renders both.
- **Prior art:** the existing Log controller test already renders the date-based Log, asserts navigation URLs (e.g. day and view in the query), the Print button's disabled states, and topbar configuration. Extend it; replace the assertions that depend on the week strip and the inline Print button.
- **Initials helper:** the move stays covered by the existing rolling-meals ledger test (no new seam).
- **Not unit-testable in jsdom; verify manually:**
  - The arrows' position doesn't change across 12 day steps and a Day↔Summary switch, at 320, 390, 640 and 1280px.
  - At 200% text the arrows wrap and don't overlap.
  - In a 568px-tall window the panel scrolls.
  - The person list ends at the calendar's bottom edge.
- **Finish with** the design-system check, lint, typecheck and the CI design check.

## Out of Scope

- The older plan-owned log pages and their header controls.
- Marking logged days in the calendar. If wanted later, it needs a calendar wrapper, because the primitives are immutable.
- Changing the search box's 14px text, which can make iOS zoom. That needs a design-system exception.
- Requiring names for household members.
- Telling apart members with identical names.
- Stopping navigation into future days.
- A bottom-sheet version of the panel on phones.

## Further Notes

- **Where this came from:** the `/proto/log-navigation` prototype (variant "Hybrid"), a worst-case data pass, and an interview. The prototype's data toggle (Demo / Worst case / One / 100 people) holds the worst-case household: a 40-character name, an empty name, emoji, CJK and Arabic names, duplicates, previous-year dates, a range across New Year, 100 members and a 92-day range. Delete the prototype once this ships.
- **Rejected directions:**
  - **Current** (segmented person tabs, week strip, calendar button): doesn't scale and has two day pickers.
  - **Toolbar everywhere:** fine, but Context is calmer on wide screens.
  - **Week** (person in the header, week grid as the only picker): kept intake at a glance, but used the most height and crowded the phone header.
  - **Context everywhere:** on phones, switching person takes two taps and the panel covers the screen.
- **Rejected desktop button widths:** 320px (empty space), 256px (wider than needed), 224px (no headroom past 6-letter names), 208px (Jagoda and Nelson get cut off).
- **Publishing:** this spec is a file by request. To publish it to an issue tracker with the `ready-for-agent` label, run `/setup-matt-pocock-skills` first; no tracker or label vocabulary is configured for this project yet.
