---
name: jagoda-add-ingredient
description: Use when adding an ingredient to this project's catalog, researching a Continente product, updating ingredient details or product links, or replacing an ingredient across selected recipes. Requires an exact preview and user approval before database writes.
---

# Add Ingredient

## 1. Inspect Before Proposing

Read `prisma/schema.prisma` and inspect comparable catalog records in the target database using a read-only transaction. Confirm the target environment; ask if it is not established. Obtain credentials from an authorized environment or connection, never from this skill. Never put credentials in committed files, proposals, or command arguments; use environment-based connection configuration.

Search for the ingredient by name, slug, category and product URL. Compare preparation states: fresh, frozen, dried, canned and brewed are distinct ingredients, not interchangeable duplicates. If the same ingredient already exists, propose updating that record or using it instead of creating a duplicate.

Look up existing categories and units rather than inventing IDs. Check `public/icons/ingredients/` for a matching icon and report its exact filename. If no icon fits, state that and ask before creating an asset. Never overwrite an existing file in `public/icons/ingredients/` without explicit user permission, and ask before replacing any icon an existing ingredient already uses.

Resolve ambiguous preparation before choosing nutrition or conversions. For example, ask whether black tea means dry tea/tea bags or a brewed drink: zero nutrition and a millilitre conversion describe the drink, not the dry product.

Completion: identify the intended ingredient state, duplicate status, category, icon and comparable unit conventions. Keep all database work read-only until step 4.

## 2. Research Continente

Always include a relevant Continente category browsing link for the user to check, even when a product link is supplied. Confirm the category URL through a page, search result or existing verified source; do not manufacture a URL from a guessed category slug.

Use an available Continente MCP if connected. Otherwise use website fetching, search or an available browser; do not claim an MCP exists or install one without a request.

If the user supplied a product URL, inspect that product first. Otherwise search the relevant category for a product matching the intended preparation state. Suggest a direct product link only when a source identifies that exact product and URL.

If access is blocked, try one available alternative source or method. If that also fails, report the limitation, provide the category link with its verification status, and ask the user to choose a product. Never present an unverified product as verified. If no category URL can be established, explicitly flag the missing link and ask the user to supply it.

Extract product name, package weight and nutrition per 100 g or 100 ml with the basis stated. Separate label facts from estimates. A product title does not establish a complete ingredient list. Missing nutrition is unknown, not zero.

If nutrition is unavailable, propose comparable values only for the same preparation state, name their source and label them as estimates. Ask the user to approve those estimates or supply the label. Never copy dry values to brewed ingredients or the reverse.

Completion: have a category link or an explicit unresolved-link notice, a product link or search limitation, and a source or explicit uncertainty for nutrition and package conversions.

## 3. Present the Proposal and Stop

Show every field that will be added or changed in a compact table:

| Field | Proposed value |
| --- | --- |
| Operation and environment | Create or update; target environment |
| Name and preparation state | Generic name; fresh/frozen/dry/brewed/etc. |
| Category | Exact existing category name |
| Continente category | Browsing link and verification status |
| Product | Direct link and product title, or not selected |
| Brand | Blank unless the user explicitly requests a brand |
| Descriptor | Proposed value or blank |
| Icon | Existing filename or unresolved |
| Slug | Proposed slug following comparable records |
| Scope | Shared catalog or specific user, following the request |
| Default unit | Exact existing unit |
| Conversions | Each supported unit and grams per unit |
| Nutrition and basis | kcal, protein, fat and carbohydrate per 100 g or 100 ml |
| Evidence | Label/source details; explicitly identified estimates |

Linking a branded product does not authorize storing its brand. Keep generic ingredients reusable by leaving brand blank by default. Add a pack conversion only with a known pack weight. Do not assume every liquid weighs 1 g/ml.

End with: "Nothing has been changed. Please confirm these details before I write to the database."

An initial "add this" request authorizes research and a proposal, not a write. Wait for explicit approval of the displayed proposal. A later "add it, but no brand" approves that proposal with the stated correction. If new research changes any other field, present the revised proposal and wait again. A supplied link after a proposal may approve a link-only update; leave all other fields unchanged.

## 4. Apply Only the Approved Change

If the request also replaces an ingredient in recipes, query the requested recipe scope read-only and preview every affected recipe, quantity and unit before writing. Match explicit category membership, not guessed recipe names. Mark archived matches separately and make their inclusion explicit in the proposal. Inspect member-specific ingredient overrides so replacements do not silently undo personal choices. Keep quantities and units unchanged unless a conversion is separately approved. List out-of-scope matches that will remain unchanged. Approval of a new ingredient alone does not approve replacing recipe references.

Recheck duplicate status and referenced categories/units immediately before writing. If the relevant record changed since approval, stop and show the difference rather than overwriting it.

Use one transaction for the ingredient and its unit conversions, with error-stop behavior and expected row-count checks. Roll back on any unexpected result. Use parameterized queries or safe client bindings, and generate IDs using the project's established mechanism. Do not silently upsert a conflicting ingredient.

Keep unrelated ingredients, category ordering, recipes and shopping lists unchanged. Category creation or moving existing items requires a separate explicit proposal and approval; adding an ingredient is not authorization to reorganize the catalog. For approved recipe replacements, update only the listed references, recheck their old ingredient and scope, and verify affected row counts. Preserve recipe instructions, quantities, units and member overrides. Do not rewrite existing shopping-list entries unless that was explicitly approved.

## 5. Verify and Report

After commit, read back the ingredient, category, icon, product link, blank/default fields, nutrition and conversions. Compare every approved field and confirm exactly one intended ingredient was created or updated.

Report the verified result and any estimated nutrition still in use. If the write failed or the result cannot be verified, state that explicitly; an attempted query is not evidence of success. On a retry, check whether the previous transaction committed before issuing another insert.
