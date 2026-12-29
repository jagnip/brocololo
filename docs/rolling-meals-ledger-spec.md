# Rolling meals ledger with selection

Status: Draft for review. Implementation is paused.

## Problem Statement

Rolling meals currently separates cooked inventory from planned meals. The user has prototyped a combined ledger that is easier to scan, including when a meal feeds several people. Mobile row actions must remain reachable without squeezing the meal name between buttons. Desktop needs checkboxes and Select all for the same selection workflow.

The chosen direction is the prototype's Select option with avatars, on both desktop and mobile. The comparison picker and fixture controls are not part of the app feature.

## Solution

Replace the production Rolling meals content with one responsive ledger of cooked and planned meals. Show the meal name, status badge, meal count and audience avatars. Desktop also shows source information and row actions. Mobile omits source information and puts actions in a selection bar.

Desktop users select rows through checkboxes and Select all. Mobile users tap a thumbnail or long-press a row to start selecting. Selected meals can be removed together after confirmation. Exactly one editable selection also exposes Adjust.

Keep the existing distinction between discarding cooked inventory and stopping planned meals from rolling. This is a presentation and interaction change, not a redesign of the rolling lifecycle.

## User Stories

1. As a household member, I want cooked and planned rolling meals in one list, so that I can review available meals in one place.
2. As a household member, I want Cooked and Planned badges, so that I can distinguish inventory from meals that still need cooking.
3. As a household member, I want meal counts to represent planned occurrences rather than individual eaters, so that a meal for five people does not look like five separate meals.
4. As a household member, I want audience avatars instead of long name lists, so that meals for larger households fit the row.
5. As a household member, I want the whole household represented by avatars too, so that audience presentation is consistent.
6. As a household member, I want single-person rows to show only the avatar, so that names do not reappear beside a single avatar.
7. As a household member, I want one-letter initials unless household members share that letter, so that avatars remain simple without needless ambiguity.
8. As a household member, I want initials to stay consistent across rows, so that the same letter keeps referring to the same person.
9. As a household member, I want to open the +N audience overflow, so that I can see the remaining people's full names.
10. As a desktop user, I want a checkbox beside each meal, so that I can select meals without opening their recipes.
11. As a desktop user, I want Select all and a selection count, so that I can act on the full list or a subset.
12. As a desktop user, I want existing per-row actions to remain available, so that a single action does not require selection first.
13. As a mobile user, I want to tap a thumbnail to select a meal, so that row actions do not consume the text area.
14. As a mobile user, I want to long-press a row to select it, so that selection has a second touch entry point.
15. As a mobile user, I want scrolling to cancel an unfinished long-press, so that scrolling does not select meals accidentally.
16. As a mobile user, I want taps on rows to toggle selection once selection has started, so that I can build a selection quickly.
17. As a mobile user, I want outlined actions in the top selection bar, so that the actions match the app's design system.
18. As a mobile user, I want Select all in a floating control below that bar, so that it is available without crowding the actions.
19. As a mobile user, I want source information omitted, so that status, count and audience have priority.
20. As a household member, I want Adjust when exactly one editable row is selected, so that I can change cooked inventory or unassigned planned meals.
21. As a household member, I want a confirmation explaining what bulk removal does, so that I do not confuse discarding inventory with stopping rollover.
22. As a household member, I want failures and concurrent changes reported accurately, so that I know what remains to be done.
23. As a keyboard user, I want named selection controls, visible focus and Escape to clear selection, so that the workflow does not require a pointer.
24. As a screen-reader user, I want audience names and selection state exposed, so that initials and color are not the only information.
25. As a household member, I want long names, missing images and empty lists handled, so that the ledger remains usable with real household data.

## Implementation Decisions

### Route and layout

- Keep the production route at `/storage`, named Rolling meals in navigation and breadcrumbs.
- Use the Select option as the only production layout. Do not ship the prototype picker, fixture controls or variant keyboard shortcuts.
- Replace the two section headings and plan-group headings with one ledger. Do not add an upper summary such as "1 cooked and stored / 13 planned" or explanatory page subtitle.
- Keep the existing app header. With back navigation, its mobile title is centered relative to the screen, not the space remaining after the back link.
- Preserve the prototype's date-based ordering and plan-specific row separation. A cooked lot remains a distinct row. Planned rows from different plans remain distinguishable on desktop.
- Desktop columns are Meal, Status, Meals for, From and Actions. Mobile shows the thumbnail, meal name, status badge and count/audience groups; From is absent.
- Multiple audience groups can appear within a row. Do not silently merge distinct count/audience groups into a different meaning.
- Long meal names truncate without widening the table or hiding controls. Keep full titles available to assistive technology and through the existing hover-title pattern.
- Use existing design-system typography, spacing, surfaces, Button, Checkbox, Avatar, Popover and confirmation/dialog components. Do not edit base UI primitives.
- Once this spec is approved, update the design guidance that currently requires separate cooked and planned sections. The prototype itself is the visual reference, not a new set of tokens.

### Audience presentation

- Show up to three audience avatars followed by +N when people remain. The whole household follows the same rule; do not substitute "Everyone" in this layout.
- Do not show names beside avatars, including single-person audiences. Expose full names to screen readers and on avatar hover. Opening +N shows the remaining avatars and full names.
- Start with the first grapheme of the first name, uppercased. When people share that letter, use two letters for those people: first and last word initials for multi-word names, or the first two graphemes for one-word names. Ignore conventional suffixes when deriving initials.
- Resolve initial collisions across the household and all people represented in the list, not independently for each row.
- Identify people and audience groups by member IDs, not display names. Two members with the same name must not collapse into one person.
- Two-letter initials are not guaranteed to be unique. Retain full accessible names rather than inventing a third-letter or color-coding rule in this change.
- Use authoritative audience data where available. Do not assign a batch-storage audience to an individual unit solely from unrelated record ordering. Where the existing model cannot establish an audience, retain an explicit unknown/empty display instead of presenting a guess as fact.

### Desktop selection

- Show a checkbox beside each row's thumbnail, plus Select all above the ledger.
- Keep a stable toolbar area with the selection count in body typography. Removing all selection must not shift the table.
- Select all selects every row in the current ledger. Activating it when every row is selected clears the selection. For a partial selection, activating it selects the remaining rows.
- Keep the primitive's existing checkbox rendering. Do not depend on a newly styled indeterminate icon.
- Show outlined Adjust only for exactly one editable row. Show outlined Remove, disabled when nothing is selected, and a clear-selection control.
- Keep recipe links, audience popovers and per-row actions independent of checkbox selection.

### Mobile selection

- With no selection, tapping the meal link opens its recipe. Tapping the thumbnail selects the row.
- Long-pressing a non-interactive part of a row for 450 ms selects it. Movement beyond 10 CSS pixels cancels an unfinished press. Release, pointer cancellation and unmount clear pending timers.
- Do not start row long-press selection from buttons, links, checkboxes or popover triggers. Their normal interaction takes priority.
- Once selecting, tapping a non-interactive part of a row toggles it. A completed long-press must not also trigger a second toggle or recipe navigation.
- The selection bar covers the mobile app header. It contains clear selection, the count in Geist body typography, and one or two outlined icon actions: Remove, plus Adjust when applicable.
- Match the app header's alignment and safe-area handling. Controls have at least 44 CSS pixel touch targets.
- Select all floats below the selection bar in an outlined card-surface pill with an existing rose shadow token. It does not push the page down.
- Hide per-row actions on mobile. All applicable actions remain reachable through selection.
- Clearing the selection or pressing Escape exits selection mode. Selecting all and then clearing must restore normal recipe navigation.
- Reconcile selection after refreshed data or viewport changes. Hidden or removed rows must not leave an incorrect count or inaccessible action state.

### Actions and data safety

- Reuse production authentication, ownership checks, optimistic versions and existing storage/rolling lifecycle operations.
- Adjusting a cooked lot retains count and cooking-audience editing. Its valid count remains 0 through 99, with a non-empty audience.
- Adjusting planned meals is available only for unassigned quantities, within the existing adjustment contract. Scheduled quantities cannot be edited through that control.
- Keep single-row cooked discard and planned stop-rolling dialogs on desktop, including their existing quantity/unit selection.
- Bulk Remove discards the full selected cooked quantities and stops all selected planned units from rolling. Confirmation states the cooked and planned quantities separately.
- Confirmation must describe scheduled slots and batch-storage effects accurately. Do not promise that every part of a saved plan is unchanged when stopping a batch remainder changes its storage allocation.
- Group selected planned units by entry ID before mutation. Multiple displayed rows sharing an entry must not send repeated requests with the same stale version.
- Respect request-size limits, including the current 99-unit stop limit. Grouping or chunking must maintain correct versions and stop on conflict; do not guess a new version after a failed request.
- Bulk operations may partially succeed under the existing action contracts. Report partial results, refresh affected data, and preserve or reconstruct selection for failed rows where they still exist. Never present partial success as full success or blindly clear every failed row.
- Handle thrown failures as well as structured error results. Close or retain dialogs according to the actual result; do not leave loading controls stuck.
- Preserve the production migration-required alert and cooked inventory availability. Unexpected planned-data failures must not become a false empty list.
- Keep read queries user-scoped. Prefer a consistent snapshot for the ledger's units, plan/source metadata and audiences.
- No schema migration or rolling-lifecycle redesign is assumed. If authoritative audience lookup or safe grouped mutation requires a new contract, resolve that before implementation rather than copying the prototype's inference.

## Testing Decisions

The proposed primary test boundary is the production Rolling meals page with server reads/actions mocked at their existing boundaries. Use user-visible behavior rather than internal state or Tailwind classes. This test boundary is proposed for review before implementation starts.

- Extend the existing storage page/container and component test patterns. Cover combined cooked/planned rows, ordering, row separation, migration handling, unexpected read failures and the unified empty state.
- Add ledger interaction tests for individual selection, partial selection, Select all, clear selection, Escape, editable-single selection and disabled actions with no selection.
- Test that recipe links and +N popovers work without accidental selection. Test the mobile transition from normal navigation to selection and back.
- Exercise long-press timing with controlled timers, including movement, release, cancellation, unmount and suppression of the follow-up click.
- Test mixed cooked/planned confirmation text and mutations. Include two displayed rows sharing one entry, more than 99 selected units, stale versions, structured failures, thrown failures and partial success with failed rows remaining actionable.
- Test ID-based audiences with duplicate names, shared initial letters, one-word names, accented/CJK graphemes, an empty audience, and five or more people. Check that +N opens the remaining full names and names do not appear inline.
- Use browser-level coverage for the real responsive layout and touch interaction. Check mobile, intermediate/sidebar widths and desktop. Assert table containment, reachable controls, centered header title and absence of mobile From content; do not assert token class names.
- Reuse the prototype's worst-case scenarios as test data, without exposing fixture rows to production mutations: long/unbroken meal names, missing images, split audiences, duplicate meal names, 99-meal quantities, empty/one-row lists and 40 rows.
- Verify keyboard focus, accessible labels, selected state and confirmation focus handling.
- Run focused tests plus `npm run lint-dev && npm run typecheck`. A rendered desktop/mobile pass is required; clean static checks alone do not prove alignment or touch behavior.

## Out of Scope

- Changes to planner generation, recipe eligibility, meal completion, logs, groceries or household membership.
- A new definition of a meal, new cooked/planned lifecycle states, or automatic repair of legacy rolling data.
- New schemas, avatar colors, uploaded profile photos or rules guaranteeing unique initials beyond two letters.
- Promoting other prototype variants or keeping a layout preference setting in production.
- Editing unrelated worktree changes, removing the prototype route, or publishing an issue without a separate request.
- A general app-header redesign. Preserve the centering correction already confirmed by the user.

## Further Notes

- The user selected avatars, no inline names, avatars for Everyone, hidden mobile From information, and Select on both desktop and mobile through the prototype conversation.
- Desktop row buttons remain available because the selected prototype retained them. Mobile uses selection actions instead.
- The current prototype is not production-ready action code. In particular, its sequential bulk requests can conflict on shared entries and its broad planned-query catch hides real failures.
- This draft distinguishes selected interaction decisions from proposed production safeguards. Review the primary test boundary and any required data-contract changes before implementation resumes.
- No new production implementation was completed before the user paused the task for this spec.
