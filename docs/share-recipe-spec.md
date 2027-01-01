# Spec: Share a recipe

Status: ready for implementation. All decisions and test seams confirmed. It includes a design-system fix to the Dialog close button, which ships first as its own change.

Decided from three prototypes and the feedback on them:

- `/proto/share-recipe`: layout of the public recipe page. Picked **"Cook along · recipe page"**, then read-only ingredient rows **"Amount trailing"**.
- `/proto/share-trigger`: how sharing starts, plus the dialog close-button comparison. Picked **"Menu + dialog"**, with the **"Optical padding"** dialog header.

UI names: **Share recipe** (menu item and dialog title), **share link**, **share page**, **Stop sharing**. Terms are defined in the project glossary (see Further Notes).

## Problem Statement

I want to send a recipe to people who don't use the app, such as friends or family outside my household. Today a recipe only exists behind sign-in, and the recipe page is built around my household: Cooking for, per-person portions, preferences, Add to log. None of that means anything to an outsider, and some of it is private.

The recipient needs the recipe as written. They should be able to scale it to the number of portions they're cooking and see nutrition for one standard portion. Editable amount and unit fields next to each ingredient confuse someone who only wants to read and cook.

Shared recipes are also a way to bring people into the app, so the page should say where it comes from and link back to it.

## Solution

**Sharing (owner).** On a recipe page, the "…" menu has **Share recipe**. It opens a dialog in the same pattern as grocery list sharing:

- **Not shared:** the description says what the recipient sees and what stays private, with one action, **Create link**.
- **Shared:** a read-only **Share link** field, **Copy link** (primary; copies the link and closes with a "Link copied" toast), **Preview** (opens the share page in a new tab) and **Stop sharing** (the link stops working, "Sharing stopped" toast).
- **Links:** one share link per recipe. It doesn't expire, and reopening the dialog shows the same link.

**Share page (recipient, no account).** A public page opened from the share link. It reuses the recipe page's sections and look, with the household removed:

- **Header:** the app logo (rose cooking-pot tile plus "Turniply", tile only on phones) links to the landing page. A divider follows, then the recipe name.
- **Under the header:** the badge row shows hands-on time, total time and the meal occasion, protein and recipe type categories.
- **Desktop, left column (wider):** photo gallery, Instructions (with each step's linked ingredient amounts), Notes.
- **Desktop, right column:** stays in view while scrolling. It holds a **Portions** card with a stepper, a **Nutrition** card (Per portion / All N), then Ingredients.
- **Phone order:** badges, photo, Ingredients, Instructions, Notes. A bar pinned to the bottom holds the portions stepper and per-portion nutrition (kcal, then fat, carbs and protein).
- **Ingredient rows (Amount trailing):** read-only cards in the DESIGN.md ingredient card pattern:
  - 28px icon, name as the title, muted `Description · Brand` line below it, compact card without a description
  - the scaled amount with unit at the trailing edge, medium weight
  - a note, when present, in the card's muted bordered footer with an alert icon
  
  There are no amount fields, unit dropdowns or per-row edits.
- **Amounts:** only the portions stepper changes them. Nothing is saved; a reload starts from the recipe's own serving count.

**Dialog close-button fix (design system).** In every dialog the X sits above the title and in from the corner. It moves into the header's title row, centred on the title, with optical padding so the gaps you see match and a roomier title-to-description gap.

## User Stories

### Owner: sharing

1. As a recipe owner, I want a Share recipe item in the recipe "…" menu, so that I can share without cluttering the header.
2. As a recipe owner, I want the dialog to tell me what the recipient sees and what stays private before I create a link, so that I share knowingly.
3. As a recipe owner, I want to create a share link with one action, so that sharing is quick.
4. As a recipe owner, I want to copy the link and have the dialog close with a "Link copied" toast, so that I can paste it into a message straight away.
5. As a recipe owner, I want to preview the share page in a new tab, so that I see exactly what the recipient will see.
6. As a recipe owner, I want to stop sharing, so that a link I sent can't be opened any more.
7. As a recipe owner, I want the dialog to show the existing link when I reopen it, so that I can copy it again without creating a new one.
8. As a recipe owner, I want my link to keep working until I stop sharing, so that people who saved it can come back to it.
9. As a recipe owner whose link leaked, I want to stop sharing and create a link again to get a different link, so that the old one is dead.
10. As a recipe owner, I want a clear error ending in "Try again." if a link can't be created, copied or stopped, so that I know what to do.
11. As a recipe owner, I want only my own recipes to be shareable by me, so that nobody can create links to someone else's recipe.
12. As a recipe owner, I want the share page to reflect later edits to my recipe, so that recipients always see the current version.
13. As a recipe owner, I want my household members, portion sizes, preferences, logs and plans never to appear on the share page, so that my family's data stays private.
14. As a recipe owner, I want my ingredient catalog not to be exposed, so that only the recipe's own ingredients are visible.
15. As a recipe owner, I want archiving a shared recipe to keep its link working, so that tidying my library doesn't break links I sent.
16. As a recipe owner, I want Share recipe hidden while a recipe is archived, so that I don't start sharing recipes I've put away.
17. As a recipe owner, I want a link to stop working when I permanently delete the recipe, so that deleted recipes don't stay public.
18. As a grocery list owner, I want the grocery share dialog to say "Stop sharing" too, so that both dialogs use one term.

### Recipient: share page

19. As a recipient without an account, I want to open the share link without signing in, so that I can read the recipe immediately.
20. As a recipient, I want to see the app's logo in the header and be able to click it, so that I know where the recipe comes from and can find the app.
21. As a recipient, I want the recipe name, times and categories at the top, so that I know what I'm cooking and how long it takes.
22. As a recipient, I want to see the recipe photos, so that I know what the dish should look like.
23. As a recipient, I want to set the number of portions, so that ingredient amounts match what I'm cooking.
24. As a recipient, I want the portions to start at the recipe's own serving count, so that the first view is the recipe as written.
25. As a recipient, I want nutrition for one standard portion (kcal, fat, carbs, protein), so that I know what one portion contains.
26. As a recipient, I want per-portion nutrition to stay the same when I change portions, so that the number always means one portion.
27. As a recipient, I want to switch nutrition to the whole batch ("All N"), so that I can see totals for everything I cook.
28. As a recipient, I want ingredients grouped as the author grouped them, so that the recipe is easy to follow.
29. As a recipient, I want each ingredient as a read-only card with its amount at the trailing edge, so that I can scan what I need without fields I might accidentally change.
30. As a recipient, I want ingredient icons on the cards, so that I recognise ingredients at a glance.
31. As a recipient, I want each ingredient's description and brand on a muted second line, so that I buy the right product without a cluttered name.
32. As a recipient, I want ingredient notes shown on the card, so that I don't miss details like "room temperature".
33. As a recipient, I want grams and millilitres as whole numbers and other units to one decimal, so that amounts read naturally.
34. As a recipient, I want ingredients without an amount (salt to taste) to show their unit or nothing, so that the card still makes sense.
35. As a recipient, I want each instruction step to show the amounts of its ingredients, so that I don't scroll back to the list while cooking.
36. As a recipient, I want links inside instructions to open safely in a new tab, so that referenced pages work.
37. As a recipient, I want the author's notes, so that I get their tips.
38. As a recipient on desktop, I want portions, nutrition and ingredients to stay in view while I scroll the steps, so that I can cook from one screen.
39. As a recipient on a phone, I want ingredients directly under the photo and before the instructions, so that I can check what I need first.
40. As a recipient on a phone, I want the portions stepper and per-portion nutrition pinned to the bottom, so that I can change portions from anywhere on the page.
41. As a recipient on a touch screen, I want every control to have a 44px tap target, so that I can use it with messy hands.
42. As a recipient using a keyboard or screen reader, I want all controls labelled and focusable with a visible focus ring, so that the page is accessible.
43. As a recipient opening a stopped, unknown or deleted link, I want a not-found page, so that I understand the recipe isn't available.
44. As a recipient, I want a recipe without photos, notes, descriptions or ingredient groups to still look complete, so that missing parts don't leave gaps.
45. As a recipient, I want long recipe and ingredient names to wrap or fit, so that nothing overflows on a phone.

### Everyone: dialogs

46. As an app user, I want the dialog close X centred on the title line, so that dialogs look aligned.
47. As an app user, I want the padding around dialog content to look even, so that dialogs feel balanced.
48. As an app user, I want more space between a dialog's title and its description, so that the title stands out.
49. As a touch user, I want the dialog close button to have a 44px tap target without moving the X, so that it's easy to hit.
50. As a keyboard user, I want focus on dialog open to land where it did before, not on the X, so that I can act straight away.

## Implementation Decisions

### Delivery order

1. **Dialog primitive fix:** its own change, shipped first.
2. **Recipe sharing:** data, actions, dialog and share page, built on the fixed dialog header.
3. **Cleanup:** delete the prototype folders and revert the prototype-only changes (see below).

### Standard portion

- A **standard portion** is the recipe as written divided by its servings, ignoring every household adjustment. Before the recipe reaches the page, per-person ingredient adjustments (member adjustments) and portion sizes (member portions) are removed. This includes the adjustments nested under each instruction step's linked ingredients.
- The share page reuses the real recipe page provider and its scaling and nutrition logic unchanged. It replaces the household with **one made-up eater**: a self member with portion size 1×, empty name, fixed id. Portions = that eater's meal count, so the provider's own scaling computes the amounts. Nutrition is that eater's per-serving row. The prototype proved this: at 2 portions chicken 200 g and at 4 portions 400 g, with 295 kcal per portion both times.

  From the prototype:

  ```ts
  const STANDARD_EATER: FamilyMemberRow[] = [
    { id: "standard-portion", name: "", isSelf: true, sortOrder: 0, portionMultiplier: 1 },
  ];
  // Portions stepper → onCombinationCountChange(0, portions)
  ```

- Portions: minimum 1. The provider clamps meal counts to 99; the stepper uses a lower maximum (the prototype used 40).
- "All N" nutrition is the per-portion value × portions, rounded for display.

### Data model and access

- New share record per recipe, mirroring the grocery list share record: recipe, unique token (32 random bytes, base64url, like grocery shares), revoked-at, created-at, created-by. **No expiry column.**
- **One active share link per recipe.** Create link returns the active link if one exists. Stop sharing sets revoked-at. A later Create link makes a new token.
- A revoked or unknown token resolves to not found. Permanently deleting the recipe cascades to its shares. Archiving leaves shares active.
- A share resolver module (like the grocery share resolver) validates the token and returns the owning user and recipe id. The page loads only that recipe and the catalog entries of the ingredients it uses. It never loads the household, logs or plans.
- Owner-only server actions follow the grocery share actions: get active share link, create share link, stop sharing. Each checks that the recipe belongs to the signed-in user, and builds the URL from the app origin helper and a new share-recipe route constant. Results use the existing `{ type: "success" | "none" | "error" }` shapes, and messages follow the DESIGN.md copy rules.
- Public route: `/share/recipes/[token]`, in the existing public `(share)` route group, added to the middleware's public route list next to grocery shares. Server-rendered, with no sign-in prompt.

### Share page composition

- The share page gets a new feature-level container and layout components. It composes, unchanged:
  - the recipe page provider
  - ImageGallery, InstructionsSection, NotesSection, Subheader
  - NutritionPersonCard and NutritionPersonSummaryRow
  - QuantityStepper, SegmentedControl, Badge, Breadcrumbs, Separator, IngredientIcon
- **Read-only ingredients section (new, recipe share feature):** reads the provider's aggregated ingredient lines (ungrouped and per group, with group headings as eyebrows). For each line it renders a **read-only ingredient row**. It doesn't use IngredientItem, and it doesn't pull a shared card header out of the grocery row.
- **Read-only ingredient row (Amount trailing):**
  - Card: rounded, bordered, card surface.
  - Header: `gap-comfort`, `px-comfort`, `min-h-14 py-comfort` with a description or `min-h-12 py-1` without.
  - Content: 28px IngredientIcon in a `size-10` wrapper; title (`type-title`, wraps) over the muted `type-body` `Description · Brand` line from the catalog's description formatter, 2px apart.
  - Trailing: the amount text, `type-body` medium weight, foreground, tabular numbers, no shrink.
  - Footer: present only with a note; `border-t`, muted surface, alert icon plus the note text in muted body.
- **Amount text:** the line's resolved amount plus the unit display name (plural when the amount isn't 1). The unit comes from the recipe row's unit or the catalog conversion for the line's unit. Rounding: whole numbers for grams and millilitres, otherwise at most 1 decimal. Rows without an amount show the unit name alone, or nothing.
- Portions and Nutrition are separate cards using the same nutrition card shell. The Nutrition card has the "Per portion / All N" segmented control.
- Layout: the recipe page's 5-column grid. On desktop the left column takes 3, and the right column takes 2 and stays in view with its own scroll. On phones, DOM order plus order utilities give badges → photo → ingredients → instructions → notes, following the recipe page's existing technique. The pinned phone bar respects the bottom safe area, and the page reserves bottom space for it.
- Header: the landing page's logo lockup, a vertical separator and a single-crumb breadcrumb with the recipe name. Sticky, 56px high.
- Nothing the recipient changes is persisted.

### Share trigger and dialog

- The recipe page's "…" menu gets **Share recipe** (Share icon), placed before Edit recipe. It's hidden for archived recipes.
- Dialog states and copy (DESIGN.md copy rules):
  - Not shared: title "Share recipe". Description: "People see the photo, ingredients, steps and nutrition per portion, and can change portions. Your household, preferences and logs stay private." Action: **Create link**, which reads "Creating link…" while pending.
  - Shared: description "Anyone with this link can view the recipe.", then a **Share link** field, **Stop sharing** on the left, and **Preview** (outline) plus **Copy link** (primary) on the right. There's no "Create new link".
  - Toasts: "Link copied", "Sharing stopped". Errors: "Couldn't create link. Try again." and the same pattern for copy and stop.
- Stop sharing applies immediately, with no confirmation, as grocery sharing does.
- The grocery share dialog's "Revoke link" is renamed to "Stop sharing", and its toast to "Sharing stopped". Nothing else in the grocery dialog changes.

### Dialog primitive fix (approved; ship first)

- This edits the Dialog primitive's header and title slots, which DESIGN.md allows. It affects every dialog that shows an X: 15 today, including grocery share, delete recipe, create/edit ingredient and plan batch.
- **X placement:** the X moves from an absolute corner position into DialogHeader's title row. DialogContent stops rendering the absolute close. DialogHeader renders the close when the content's `showCloseButton` is true, read from DialogContent through context.
- **X button:** a 28px ghost icon button, the same height as the h2 title line, in muted colour. On touch screens it grows to a 44px target with negative margins so the X doesn't move.
- **Optical padding:**
  - The X is pulled 10px into the padding (6px button inset plus 4px inside Lucide's X), so the X sits 24px from the right edge.
  - DialogContent top padding drops from 24px to 16px, so the capitals of the title sit about 24px from the top (the title line adds ~7.5px above them).
  - The gap between title and description goes from 4px to 8px (`gap-item`).
- **Focus on open** stays where it went before (first field or action), not on the X.
- **Custom padding:** the 4 dialogs with zero content padding and their own header padding get their headers checked and adjusted to the same optical result. The `pr-12` workaround in the meal selection dialog header is removed.
- **AlertDialog** gets the same title → description gap for consistency. It has no X.
- **DESIGN.md:** replace "header title and description sit `gap-1` apart" with the 8px gap, and record the close-button and optical-padding rules.

From the prototype (header shape with the optical values):

```tsx
<div data-slot="dialog-header" className="flex items-start gap-item">
  <div className="flex min-w-0 flex-1 flex-col gap-item text-center sm:text-left">{children}</div>
  <DialogClose asChild>
    <Button variant="ghost" size="icon-sm" aria-label="Close"
      className="size-7 shrink-0 text-muted-foreground pointer-coarse:-my-2 -mr-2.5 pointer-coarse:-mr-4.5">
      <XIcon />
    </Button>
  </DialogClose>
</div>
// DialogContent: pt-4 instead of the 24px top padding.
```

### Prototype cleanup

- Revert the two prototype-only changes in IngredientItem: the `noteInFooter` prop, and the `Description · Brand` line on rows without ingredient swap. The share page doesn't use IngredientItem, so the in-app recipe page goes back to its current rows.
- Delete the `/proto/share-recipe` and `/proto/share-trigger` prototype folders.

### DESIGN.md additions

- Components:
  - share page: public recipe view, with household context replaced by a standard portion; Amount trailing read-only ingredient rows
  - Share recipe dialog
- The dialog close and padding rules above.

## Testing Decisions

- Tests check behaviour the user can see: rendered text, roles, input values, links and server results. They don't check class names or internals (AGENTS.md).
- **Seams**, as high as possible:
  1. **Share page, tested as one component (Vitest, jsdom).** Render it with a recipe fixture that has member adjustments, member portions, ingredient descriptions, brands, notes and a row without an amount. Assert:
     - trailing amounts at the default and at changed portions (e.g. 200 g → 400 g)
     - rounding (whole grams, one decimal for other units)
     - per-portion nutrition stays the same while "All N" scales
     - no amount fields or unit dropdowns
     - no household text ("You", "Portion split", member names, preference badges)
     - `Description · Brand` line and note text
     - phone bar values
     
     The prototype's throwaway render test did this and is the template. Prior art: the recipe page tests (provider plus sections with the recipe test helpers).
  2. **Share data access (Vitest).** Create returns the active link when one exists; stop sharing then create gives a new token; resolve returns not found for revoked, unknown and deleted; archived still resolves; actions reject other users' recipes. Prior art: the grocery share data helpers and actions.
  3. **Share recipe dialog (Vitest).** The not-shared → create → copy → stop sharing flow, toasts, and error copy, with the server actions mocked. Also that Share recipe is missing from the menu for archived recipes. Prior art: the recipe page tests (menu actions) and dialog tests in the recipe folder.
  4. **Dialog primitive (Vitest).** The X renders in the header when `showCloseButton` is true and doesn't render when it's false; Close has an accessible name; focus on open goes to the first field or action, not Close. Then run the existing dialog-using tests to catch regressions.
  5. **Public route end to end (Playwright `__test-e2e__/`).** Owner creates a link → signed-out context opens it → changes portions → owner stops sharing → link shows not found. This is the only multi-page flow, so it's the only e2e test.
- Verification per AGENTS.md: `npm run lint-dev && npm run typecheck`, `npm run design:check` after UI edits, and `npm run design:check -- --ci` before handoff.

## Out of Scope

- Sharing from the recipe list or cards, the one-tap header Share button, the share panel with a preview and WhatsApp/Email buttons. All were prototyped and rejected in favour of the menu + dialog.
- Other ingredient row layouts prototyped and rejected: editable fields (current in-app rows), grocery-card footer amounts, leading amount column.
- Unit switching and per-row amount edits on the share page.
- A "Sign up" call to action on the share page. It was suggested but not decided; the logo link to the landing page is the only route into the app for now.
- Marking steps done or an ingredient checklist on the share page.
- Kitchen fractions (¼, ⅓, ½) in amounts.
- Copying a shared recipe into the recipient's own account.
- Link expiry, link analytics, several links per recipe, and "Create new link".
- Changing the in-app recipe page layout or its ingredient rows.
- Open Graph preview images for chat apps (follow-up).

## Further Notes

- **Confirmed decisions.** From the implementation grilling round, all accepted:
  1. Revert the prototype IngredientItem changes; the share page uses its own read-only row.
  2. The read-only row is a new recipe share component, not a header pulled out of the grocery row and shared.
  3. Share links have no expiry.
  4. One active share link per recipe and no "Create new link"; Stop sharing then Create link gives a new one.
  5. Archiving keeps a link working; Share recipe is hidden while archived; permanent deletion removes the link.
  6. Stop sharing has no confirmation, and grocery sharing's "Revoke link" is renamed to "Stop sharing".
  7. The dialog primitive fix ships as its own change first.
  8. **Portion** is the UI term (data keeps `servings`).
  9. Rounding: whole numbers for grams and millilitres, otherwise at most 1 decimal.
- **Glossary:** **portion**, **standard portion**, **share link** and **share page** are defined in the root `GLOSSARY.md`.
- **Growth:** the logo lockup is the first step. A later spec should cover Open Graph metadata (recipe name, cover image) so the link previews well in WhatsApp and Messages.
