---
name: jagoda-draw-icons
description: Create ingredient or household icons as hand-written SVG matching the original Turniply set, then ship them and point prod ingredients at them. Use when the user names items that need an icon or a better icon ("make an icon for matcha", "/jagoda-draw-icons tofu, soft drink").
---

# Ingredient icons

The user only names items. Extra details are optional. Do the planning yourself, and never ask the user to fill in descriptions, filenames or references.

Read before planning:
- `docs/ingredient-icons/spec.md` section 1, for the matching rules;
- section 2, for the style rules;
- section 7, for the non-original icons you must never use as references.

## 1. Plan each item

Walk this tree for every item:

```
Does an original icon in public/icons/ingredients/ already show this product?
(Variants count: fresh/frozen, light/full-fat, cubes/pots/granules share one icon.)
├── Yes → No art. Plan a DB row update to that file.
└── No → Is it a variant of an original product's packaging or form?
    (Another flour, onion, mince, juice, milk carton, sauce bottle.)
    ├── Yes → Derive: copy that original and change only the distinguishing part.
    └── No  → Direct: draw from scratch.
```

Why: the matching rules give every distinct product its own icon, but variants share one. Derived siblings keep the set consistent and read as a family. Check by rendering candidates, never by filename alone. The folder has copies and numbered variants, such as `rice copy.svg`, `wheat02.svg` and `pumpkin_1.svg`, whose names don't say what they show.

For each Derive or Direct item, write:

- **File:** kebab-case, and it must not clash with an existing file. A redraw of a section 7 icon keeps its filename.
- **What to draw:** one object, or two at most, with the main colours and the composition in 1–2 sentences. Never plan a scene with 3 or more items, or garnishes like seeds, flowers or toppings as the identifying feature. Why: icons render at 24px in the app. In the December 2026 set, fruit mixes and plated food were the weakest icons, and every small garnish disappeared at 24px.
- **Label:** none by default. Add one generic word, like "MISO", only when the item is a jar, bottle, tub or bag that would otherwise look like another product. Why: the originals use text rarely, and brands are never allowed.
- **Must differ from:** the 1–3 existing icons it is most likely to be confused with.

Ask the user only when one of these holds; otherwise show the plan table and continue without waiting:
- the item name fits two different products ("cream" as a carton or a tub, "chips" as crisps or fries);
- an existing icon might fit, but you can't tell whether the user wants a distinct one.

Why: the review sheet is the approval point. Asking earlier makes the user do work this skill exists to remove.

## 2. Draw

Delegate drawing to Astra 6.2 subagents in the background, with at most 10 icons per subagent. Always use Astra 6.2 for drawing; do not use Opus or Sol unless the user asks for it. Use Sonnet, or Terra 6.1, for everything else. If a model is unavailable, say so. Never claim a model was used if it wasn't.

Why: in the December 2026 model test, Sonnet's hand-drawn shapes came out plainer, so drawing needs the strongest model. Ten icons per subagent leaves room in its context for references, renders and 2 revision passes.

Send each subagent its plan rows and these rules verbatim:

1. Before drawing, open both the SVG source and a render of:
   - the section 2 "Study these first" list;
   - every "Must differ from" file;
   - the Derive source.
   Never use section 7 icons as references.
2. Write the SVG code yourself. Never use image generation, tracing or embedded rasters.
3. Build every icon with `docs/ingredient-icons/tools/icon_lib.py`, from a script in `/tmp/icons-staging/<batch>-build/`, run with `python3 -I`.
   - Draw every dark line with `taper()`, never with `stroke`. Why: the originals' dark lines are tapered filled shapes. Uniform strokes made the first test icons look like generic flat vector art.
   - Use `write_icon()` for output. It produces the originals' structure: `Capa 2`, `.cls-N` classes and the empty `fill: none` 100×100 rect.
4. Match the originals' look:
   - flat fills only, and no outer outline around the whole object;
   - slightly irregular edges, never perfectly symmetric;
   - partial `#4a2d2d` contours on one or two sides, plus detail marks;
   - 1–3 white highlight strokes or dots on glossy surfaces;
   - a fine `#4a2d2d` contour on white and pale objects, so they show on a white background.
5. Colours: take every colour from an original first. A new colour must be a muted shade in the same family, and every new colour goes in the report.
6. Size and structure:
   - `viewBox="0 0 100 100"`, with the object centred and about 8 units of padding.
   - Only `<path>`, `<circle>`, `<ellipse>` and `<rect>`. Never `<use>`, `clipPath`, `fill-opacity` or `transform`. Why: the originals use none of them, and Derive edits depend on flat, readable paths.
   - Direct files stay at 2–6 KB: round to 1 decimal and merge same-colour paths. Derived files may inherit their source's size.
7. Write only the planned SVGs to `/tmp/icons-staging/<batch>/`, never copies of references. Why: in the December 2026 run, agents left 29 reference originals in staging, and copying the folder wholesale would have overwritten them in the repo.
8. Validate each file with `xmllint --noout`. Then run `node docs/ingredient-icons/tools/sheet.mjs /tmp/icons-staging/<batch> <refs>` from the repo root, with the "Must differ from" files as refs.
9. View `_check.png` and judge each icon at 24px first. Revise any icon that fails one of these:
   - it isn't recognisable at 24px;
   - it could be mistaken for a "Must differ from" icon;
   - it breaks a rule above.

   Make at most 2 revision passes, and view the sheet again after the last edit. Why: a third pass rarely improved anything in December 2026. Weak icons go back to the user instead.
10. Report each icon as file, size and a one-line verdict that names its weakest point. Also list the revision passes and the new colours.

## 3. Review

Send the user, per batch:
- a `file://` link to `_check.png`;
- the weakest icons;
- the new colours;
- files over 6 KB.

Wait for approval. Redraw only the icons the user rejects, and re-run steps 2.8–2.10 for them.

## 4. Ship

1. Copy only the approved planned files into `public/icons/ingredients/`. Before copying, diff the list against the plan. Never overwrite an original outside the plan.
   - Before copying, check each filename against `public/icons/ingredients/`. If a file already exists, never overwrite it without explicit user permission. Name the file, say whether it is an original or a section 7 icon, and show the old and new icons side by side. Wait for a yes. Why: an overwrite replaces what every ingredient using that file displays, and a plan that assumed a redraw can be wrong about whether the old file was an original.
2. Run `npm run lint-dev && npm run typecheck`.
3. Commit on a branch, never `main`. Open a PR, wait for checks, merge, and wait for the `Production – brocololo` deployment to succeed.
4. Request each new file from `https://www.turniply.com/icons/ingredients/<file>` and confirm it returns 200. Why: a DB row pointing at a file that isn't deployed yet shows the fallback icon.
5. Update the prod DB only after step 4.
   - Prod is the Neon host `ep-icy-bird`. The worktree `.env` points at a stale database, so ask the user for the connection string and never write it to a file or memory.
   1. Run read-only: `SELECT i.id, i.name, i.descriptor, c.name, i.icon FROM ingredients i JOIN ingredient_categories c ON c.id = i.category_id`. Icon values are bare filenames such as `oil.svg`.
   2. Match each item on name plus descriptor. Report any item with 0 matches, or with 2 or more matches where you can't tell which row is meant.
   3. Show the full old → new list and wait for approval.
   4. Run all updates in one transaction, as `UPDATE ingredients SET icon='<new>' WHERE id='<id>' AND icon='<old>';`. Why: the `icon='<old>'` guard skips any row someone edited since your read, instead of overwriting it.
   5. Re-read the rows and confirm every one changed.
6. If the work produced a new matching or style decision, ask whether to add it to `docs/ingredient-icons/spec.md`.
