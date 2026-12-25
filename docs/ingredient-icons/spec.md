# Ingredient icon spec

All planned ingredient icon changes in one place: what changes, what to draw, how to generate it, and how to verify it.

## 1. Context

- **Scope:** all 263 ingredients in the prod database (Neon `ep-icy-bird`) were checked against their icons in `public/icons/ingredients/`. Icons were rendered and inspected visually, not judged by filename.
- **Original set:** 349 SVGs from the first commit (`b3d096a`, 2026-01-28). They are Adobe Illustrator exports, marked by `data-name="Capa 2"` and `.cls-N` style classes. These are the style reference.
- **Non-original icons:** 34 SVGs were added later without that structure. 19 food icons came in `5642e60` on 2026-11-15, and 15 household icons in `75c6dc3` on 2026-12-25. They are listed for replacement in section 7.
- **`fallback.svg`:** the UI placeholder. It's out of scope.

### Matching rules

- **Own icon per product:** every distinct product has its own matching icon.
- **Variants share:** variants of the same product share an icon, such as fresh and frozen, light and full-fat, or cubes, pots and granules.
- **Dried herbs:** all dried herbs share `herbs-bottle.svg`.
- **Flours:** every flour has its own icon. Plain flour keeps `flour.svg`, which has a wheat emblem. Every other flour gets a sibling bag derived from it, with its own emblem.
- **Onions:** each onion type has its own icon. `onion.svg` is the regular onion.
- **Duplicate names:** ingredients with the same name are separate items. Tell them apart by descriptor and category.

### Totals

| Section | Content | Count |
|---|---|---|
| 4. Existing icon swaps | Point the DB row at a better existing SVG | 26 rows |
| 5. New icons | New SVG and a DB update | 73, plus 1 optional |
| 7.1–7.2 Food replacements | Redraw a non-original SVG under the same filename | 19 |
| 7.3 Household replacements | Redraw the household SVGs | 15, or 17 with splits |

## 2. Style rules (all new and replaced icons)

- **Follow the original icons closely.** New icons must look like they came from the same illustrator and set as the originals. Match their shapes, proportions, line weight, level of detail and colours. Don't invent a new style or simplify it.
  - **Study these first:** `sauce-jar`, `sauce-bottle`, `soy-sauce`, `ketchup`, `mayonnaise`, `pickles`, `canned`, `honey`, `oil`, `vinegar`, `soya-drink`, `milk box`, `flour`, `cocoa`, `ground-beef`, `tomato`, `garlic`, `pumpkin`, `bread`, `bread-loaf`, `yogurt`, `cream-cheese`, `cottage`, `salmon`, `fish`, `shrimp`, `olives`, `chickpeas`, `broccoli` and `carrot`.
  - **Never use as a reference:** the 34 non-original icons listed in section 7.
- **Derive from an existing icon where one fits.** Copy the file, keep its silhouette, outline and palette, and change only what makes the item different. The flour bags, onions, mince trays and juice bottles are examples. Section 5 marks these items as **Derive**.
- **Look:**
  - Flat fills, no gradients, shading, drop shadows or 3D.
  - Slightly irregular, organic hand-drawn shapes.
  - Dark brown `#4a2d2d` for details and partial contour lines, such as lids, stems, label edges, dots and texture marks. No heavy outline around everything.
  - Small white highlight strokes and dots on glossy surfaces.
- **Colour:** reuse colours from the originals before adding any new one. Examples: `#c36142`, `#fec084`, `#e01f4c`, `#f7e2c9`, `#e2963e`, `#f7bc3b` and `#d6a257`. Any new colour must be soft, slightly muted and in the same family.
- **Legibility:** each icon must read at 24px. White or pale items get a fine `#4a2d2d` contour so they stay visible on white.
- **Text:** allowed only as a short, generic, hand-lettered label, like "SOY", "MAYO" and "K" in the originals.
  - **Format:** one word or one letter, in `#4a2d2d`, on a pale label.
  - **Not allowed:** brand names, logos, slogans, numbers or long text.
  - **When to use:** most icons have none. Add one only where a jar, bottle, tub or bag would otherwise be ambiguous. The icon must still be recognisable without the word.
- **SVG format:**
  - `viewBox="0 0 100 100"` and a transparent background.
  - Centred, with about 8 units of padding.
  - A `<defs><style>` block with `.cls-N` fill classes.
  - An empty `<rect class="cls-N" width="100" height="100"/>` bounding box with `fill: none`.
- **Output:** save to `public/icons/ingredients/<file>.svg` in kebab-case, with no spaces.

## 3. Production workflow

### Model selection

- **ChatGPT subscription:** delegate direct SVG creation to Astra 6.2 subagents and other tasks to Terra 6.1 subagents.
- **Claude:** delegate direct SVG creation to Opus 5.5 subagents and other tasks to subagents using the newest Sonnet model.
- Run the appropriate subagents for the tasks rather than only switching the main session model. If a requested model or subagent is unavailable, tell the user rather than claiming it was used.

### Steps

1. **Study:** inspect the source and renders of relevant original icons from section 2. Do not use the non-original icons in section 7 as style references.
2. **Draw:** write SVG code directly for the items in sections 5 and 7, following their descriptions and the style rules in section 2. Do not generate or trace raster images. For items marked **Derive**, edit the named original SVG instead.
3. **Validate:** run `xmllint --noout` on each SVG and render comparison sheets at 24px and 150px beside relevant originals. Check the acceptance criteria in section 8 and revise as needed.
4. **Review:** the user approves each icon or asks for revisions.
5. **Apply:** after approval, update only the listed database rows in sections 4 and 5. Replacements in section 7 retain their filenames except for the specified splits.

There is no separate pilot. The former pilot items are already included in section 5 and are part of the normal production list.

## 4. Existing icon swaps (26 rows, no art)

| Ingredient | Current icon | New icon |
|---|---|---|
| Basil (dried) | `basil.svg` | `herbs-bottle.svg` |
| Oregano (dried) | `oregano.svg` | `herbs-bottle.svg` |
| Thyme (dried) | `thyme.svg` | `herbs-bottle.svg` |
| Coriander (dried) | `coriander.svg` | `herbs-bottle.svg` |
| Marjoram | `herbs-provence.svg` | `herbs-bottle.svg` |
| Curry leaves | `herbs-provence.svg` | `herbs-bottle.svg` |
| Chili (dried) | `chili.svg` | `chipotle.svg` |
| Cayenne pepper | `chili.svg` | `spices-bottle.svg` |
| Cumin (ground) | `spices-bowl.svg` | `caraway.svg` |
| Cottage cheese (full-fat) | `cream-cheese.svg` | `cottage.svg` |
| Ricotta (light) | `yogurt.svg` | `fresh-cheese.svg` |
| Quark | `cottage.svg` | `mascarpone.svg` |
| Parmesan | `cheese.svg` | `parmesan cheese.svg` |
| Skyr yogurt | `yogurt.svg` | `kefir.svg` |
| Frozen yogurt | `yogurt.svg` | `ice-cream.svg` |
| Smoked salmon | `salmon.svg` | `fish-fillet.svg` |
| Hake | `fish.svg` | `fish-steak.svg` |
| Pancetta | `bacon.svg` | `belly.svg` |
| Chicken ham | `chicken.svg` | `deli-turkey.svg` |
| Red beans (canned) | `beans.svg` | `kidney-beans.svg` |
| Savoy cabbage | `cabbage.svg` | `collard.svg` |
| Butternut squash | `pumpkin.svg` | `pumpkin_1.svg` |
| Semolina | `millet.svg` | `couscous.svg` |
| Pevide pasta | `anellini.svg` | `filini.svg` |
| Dijon mustard | `mustard.svg` | `mustard copy.svg` |
| Piri-piri sauce | `sauce-bottle.svg` | `hot-sauce.svg` |

## 5. New icons (73 + 1 optional)

Item numbers are stable IDs. Numbers #108–#110 were added later and are listed next to the other flours.

Maker: **Direct** means hand-written SVG. **Derive** means editing the named original SVG or specified sibling.

### Bakery & baking

| # | File | Ingredient(s) | Maker | What to draw | Must differ from |
|---|---|---|---|---|---|
| 1 | `bolo-do-caco.svg` | Bolo do caco | Direct | Round, flat, golden-brown Madeiran flatbread with a light flour dusting. One wedge is cut out to show pale crumb, with a small pat of green-flecked garlic butter beside it. | `bread.svg`, `bread-loaf.svg` |
| 2 | `bread-roll.svg` | Bread roll | Direct | A small, round, crusty roll with a scored cross on top and a lightly floured crust. | `bread-loaf.svg` |
| 3 | `brioche-bun.svg` | Brioche bun | Direct | A glossy, deep-golden dome bun sliced horizontally like a burger bun, with no seeds. | `bread.svg` |
| 4 | `pizza-dough-ball.svg` | Pizza dough ball | Direct | A smooth, pale-cream dough ball with a soft sheen, sitting on a small patch of flour dust. | `bread.svg` |
| 5 | `breadcrumbs.svg` | Breadcrumbs, Panko | Direct | A small bowl heaped with golden crumbs, with a few crumbs scattered outside. | `bread.svg` |
| 6 | `pita.svg` | Pita | Direct | An oval, pale-golden pita pocket, slightly opened at one end to show the pocket. | `tortellini.svg` |
| 7 | `wheat-wrap.svg` | Wheat wrap | Direct | A round tortilla folded into a quarter, with light toasted spots. | `pita.svg` |
| 8 | `brown-sugar.svg` | Brown sugar | Direct | A small bowl of amber-brown, moist sugar crystals with a few loose crystals. | `sugar.svg` |
| 9 | `powdered-sugar.svg` | Powdered sugar | Direct | A small fine-mesh sieve dusting white powder onto a soft white mound. | `sugar02.svg` |
| 10 | `aspartame.svg` | Aspartam | Direct | Two small paper sweetener sachets, one torn open with fine white powder spilling. | `sweetener-tablets.svg` |
| 11 | `erythritol.svg` | Erythritol | Direct | A clear jar of coarse white crystalline granules with a pale-blue label. | `sugar.svg`, `stevia.svg` |
| 12 | `sweetener-tablets.svg` | Sweetener (tablets) | Direct | A small pocket click dispenser with three tiny white round tablets beside it. | `dishwasher-tablets.svg` |
| 13 | `oat-flour.svg` | Oat flour | Derive (`flour.svg`) | The same sack, outline and palette, with the wheat emblem replaced by an oat panicle (a drooping seed head with a few oat grains). The flour at the top is pale cream-beige. | `flour.svg` |
| 14 | `buckwheat-flour.svg` | Buckwheat flour | Derive (`flour.svg`) | The same sack, with the emblem replaced by three triangular buckwheat groats. The flour is a soft grey-brown. | `flour.svg`, `buckwheat.svg` |
| 15 | `date-flour.svg` | Date flour | Derive (`flour.svg`) | The same sack, with the emblem replaced by two dates (one whole, one halved with its stone). The flour is a warm medium brown. | `flour.svg`, `dates.svg` |
| 108 | `cake-flour.svg` | Cake flour | Derive (`flour.svg`) | The same sack, with the emblem replaced by a small cake slice or cupcake. The flour is extra-fine and bright white. | `flour.svg` |
| 109 | `wholewheat-flour.svg` | Wholewheat flour | Derive (`flour.svg`) | The same sack, with the emblem replaced by a darker brown wheat ear and a few whole grains. The flour is a light brown, flecked with bran. | `flour.svg` |
| 110 | `rice-flour.svg` | White rice flour | Derive (`flour.svg`) | The same sack, with the emblem replaced by a few long rice grains. The flour is bright white. | `flour.svg`, `rice copy.svg` |
| 16 | `guar-gum.svg` | Guar gum | Direct | A small tub of off-white fine powder with a measuring scoop and a guar bean pod on the label. | `baking-soda.svg` |
| 17 | `potato-starch.svg` | Potato starch | Derive (`flour.svg`) | The same sack, with the emblem replaced by a small potato. The powder is bright white. | `potato.svg`, `flour.svg` |
| 18 | `custard-powder.svg` | Custard powder | Direct | A round canister of vivid yellow powder, with a spoon holding yellow powder. | `spices-bowl.svg` |
| 19 | `almond-extract.svg` | Almond extract | Direct | A small amber dropper bottle with two almonds beside it, mirroring the vanilla-extract composition. | `vanilla-extract.svg` |
| 20 | `yeast-flakes.svg` | Yeast flakes | Direct | A shaker jar of large, golden-yellow nutritional yeast flakes, with a few flakes scattered. | `yeast.svg` |

### Dairy & eggs

| # | File | Ingredient(s) | Maker | What to draw | Must differ from |
|---|---|---|---|---|---|
| 21 | `mozzarella-ball.svg` | Mozzarella (light, ball) | Direct | A glossy white ball in a small bowl of milky whey, with a fine contour. | `cottage.svg` |
| 22 | `mozzarella-shredded.svg` | Mozzarella (light, shredded) | Direct | An open bag spilling a pile of pale-cream cheese shreds. | `cheddar.svg` |
| 23 | `cream.svg` | Single cream, Double cream | Direct | A small carton beside a pouring jug, with a thick white cream drip. | `milk.svg`, `sour cream.svg` |
| 24 | `requeijao.svg` | Requeijão | Direct | A short glass cup of white spreadable cheese with a soft swirl on top, a lid leaning beside it and a butter knife. | `cream-cheese.svg` |
| 25 | `danonino.svg` | Danonino | Direct | Two small kids' fromage-frais pots side by side, strawberry pink with foil lids. No brand. | `yogurt.svg` |
| 26 | `egg-white.svg` | Egg white | Direct | A small glass bowl of glossy egg white (clear, with white highlights and a pale-blue tint) beside an empty eggshell half. | `egg.svg` |
| 27 | `egg-yolk.svg` | Egg yolk | Direct | An eggshell half holding a bright orange yolk. | `egg.svg` |

### Drinks & coffee

| # | File | Ingredient(s) | Maker | What to draw | Must differ from |
|---|---|---|---|---|---|
| 28 | `drink-powder.svg` | Bolero | Direct | A small instant drink sachet with a fruit splash motif, next to a glass of bright orange drink. No brand. | `coffee.svg` |
| 29 | `matcha.svg` | Matcha powder | Direct | A small ceramic bowl of bright-green matcha powder with a bamboo whisk. | `tea.svg` |
| 30 | `almond-milk.svg` | Almond milk | Direct | A beige carton with an almond motif and a small glass of off-white milk. | `soya-drink.svg`, `milk.svg` |
| 31 | `soft-drink.svg` | Soft drink (zero) | Direct | A dark cola can with a ring-pull, condensation drops and a few bubbles. No text or logo. | `red-wine.svg` |

### Fish

| # | File | Ingredient(s) | Maker | What to draw | Must differ from |
|---|---|---|---|---|---|
| 32 | `cod.svg` | Cod | Direct | A whole cod in side view, olive-grey and speckled, with a pale lateral line, a chin barbel, fins and a simple eye. | `fish.svg`, `salmon.svg`, `tuna.svg` |
| 33 | `bacalhau.svg` | Bacalhau (demolhado) | Direct | A split, flattened salt cod: a triangular pale-cream flesh side with a grey skin edge and a few salt crystals. | `cod.svg` |
| 34 | `seafood-mix.svg` | Seafood mix | Direct | A small bowl with a shrimp, a mussel and a squid ring. | `shrimp.svg` |

### Fruit & vegetables

| # | File | Ingredient(s) | Maker | What to draw | Must differ from |
|---|---|---|---|---|---|
| 35 | `lemon-juice.svg` | Lemon juice | Derive (`lemon.svg`) | A small glass bottle of pale-yellow juice with a lemon half beside it. | `lemon.svg` |
| 36 | `lime-juice.svg` | Lime juice | Derive (#35) | The same composition as #35, with green juice and a lime half. | `lime.svg` |
| 37 | `red-berries-mix.svg` | Red berries mix | Direct | A small cluster of a raspberry, a blackberry, a strawberry and a redcurrant sprig. | `blueberries.svg` |
| 38 | `bean-sprouts.svg` | Bean sprouts | Direct | A loose bunch of white sprouts with pale-yellow heads and thin tails, with a fine contour. | `beans.svg` |
| 39 | `bell-pepper-mix.svg` | Bell pepper (colour mix) | Direct | Three overlapping bell peppers in red, yellow and green. | `pepper-red.svg`, `pepper-medley.svg` |
| 40 | `white-onion.svg` | White onion | Derive (`onion.svg`) | The same composition (a whole onion plus a cut half showing its rings), with a white, pale-cream skin and a fine contour. | `onion.svg` |
| 41 | `red-onion.svg` | Red onion | Derive (`onion.svg`) | The same composition, with a deep magenta-purple skin and purple-and-white rings on the cut half. | `onion.svg`, `white-onion.svg` |
| 42 | `edamame.svg` | Edamame | Direct | Three bright-green fuzzy pods, one opened with three plump beans showing. | `green-peas.svg`, `soy-beans.svg` |
| 43 | `mixed-veg.svg` | Macedónia | Direct | Diced carrot cubes, peas, green bean pieces and corn kernels in a small bowl. | `green-peas.svg` |
| 44 | `grilled-veg-mix.svg` | Grilled veg mix | Direct | Grilled slices of courgette, aubergine and red pepper with dark char lines. | `zucchini.svg` |
| 45 | `side-veg.svg` | Side veg | Direct | A small plate with a broccoli floret, carrot sticks and green beans. | `broccoli.svg`, `mixed-veg.svg` |
| 46 | `side-carbs.svg` | Side carbs | Direct | A small plate with a rice mound and two potato wedges. | `buckwheat.svg`, `rice.svg` |

### Meat

| # | File | Ingredient(s) | Maker | What to draw | Must differ from |
|---|---|---|---|---|---|
| 47 | `chicken-mince.svg` | Chicken mince | Derive (`ground-beef.svg`) | The same tray, with pale-pink mince. | `ground-beef.svg` |
| 48 | `pork-mince.svg` | Pork mince | Derive (`ground-beef.svg`) | The same tray, with medium-pink mince and white fat specks. | `ground-beef.svg`, `chicken-mince.svg` |

### Snacks & spreads

| # | File | Ingredient(s) | Maker | What to draw | Must differ from |
|---|---|---|---|---|---|
| 49 | `mints.svg` | Mints | Direct | A small flat dispenser with white round mints spilling out and a mint leaf on the label. No brand. | `mint.svg` |
| 50 | `peanut-butter.svg` | Peanut butter | Direct | A glass jar of brown peanut butter with a dark-brown lid, a knife resting on top with a swipe of spread, and a peanut in its shell beside it. | `peanuts.svg` |
| 51 | `pistachio-cream.svg` | Pistachio cream | Direct | A jar of soft-green spread with a spoon and two pistachios. | `pistachio.svg` |
| 52 | `hummus.svg` | Hummus | Direct | A shallow bowl of beige hummus swirl with an olive oil drizzle, a paprika dusting and three chickpeas. | `chickpeas.svg` |

### Grains & other

| # | File | Ingredient(s) | Maker | What to draw | Must differ from |
|---|---|---|---|---|---|
| 53 | `rice-paper.svg` | Rice paper | Direct | A stack of round, translucent sheets with a fine cross-hatch texture and a fine contour. | `rice.svg` |
| 54 | `tofu.svg` | Tofu | Direct | A white tofu block on a small plate, with one cube cut off and set apart, and a fine contour. | `brie-cheese.svg`, `feta.svg` |

### Sauces, oils & vinegars

| # | File | Ingredient(s) | Maker | What to draw | Must differ from |
|---|---|---|---|---|---|
| 55 | `caesar-sauce.svg` | Caesar sauce | Direct | A squeeze bottle of creamy off-white dressing with a romaine leaf. It may carry the label "CAESAR". | `mayonnaise.svg` |
| 56 | `cranberry-sauce.svg` | Cranberry sauce | Direct | A jar of deep-red sauce with cranberries beside it. | `sauce-jar.svg` |
| 57 | `miso-paste.svg` | Miso paste (white) | Direct | A tub of light-beige paste with a wooden spoon. It may carry the label "MISO". | `sauce-jar.svg` |
| 58 | `oyster-sauce.svg` | Oyster sauce | Direct | A dark-brown glass bottle with an oyster-shell motif on the label. | `sauce-bottle.svg` |
| 59 | `sweet-chili-sauce.svg` | Sweet chili sauce | Direct | A clear bottle of translucent red-orange sauce with visible chili flakes. | `hot-sauce.svg` |
| 60 | `sriracha.svg` | Sriracha | Direct | A red chili-sauce squeeze bottle with a green nozzle cap and a slightly tapered body. No text. | `ketchup.svg` |
| 61 | `liquid-seasoning.svg` | Maggi seasoning | Direct | A tall, slim dark-brown bottle with a red cap and a yellow label. No brand. | `soy-sauce.svg` |
| 62 | `rapeseed-oil.svg` | Rapeseed oil | Direct | A bottle of bright-yellow oil with a small yellow rapeseed flower sprig. | `oil.svg` |
| 63 | `sesame-oil.svg` | Sesame oil | Direct | A bottle of amber-brown oil with a few sesame seeds. | `oil.svg` |
| 64 | `red-wine-vinegar.svg` | Red wine vinegar | Direct | A cruet of red-purple vinegar with a small grape bunch. | `vinegar.svg` |
| 65 | `malt-vinegar.svg` | Malt vinegar | Direct | A brown bottle with a shaker cap in chip-shop style. | `vinegar.svg` |
| 66 | `balsamic-glaze.svg` | Balsamic glaze | Direct | A dark squeeze bottle with a glossy drizzle swirl beside it. | `soy-sauce.svg` |

### Tinned

| # | File | Ingredient(s) | Maker | What to draw | Must differ from |
|---|---|---|---|---|---|
| 67 | `stock-cube.svg` | Chicken stock (cubes, pots, granules) | Direct | A foil-wrapped cube with a chicken drumstick motif, next to one unwrapped golden cube. | `chicken-head.svg`, `spices-bottle.svg` |
| 68 | `tinned-tomatoes.svg` | Tomato (tinned, chopped) | Direct | An open tin with the lid peeled back, filled with chopped red tomato pieces, and a plain red label. | `tomato.svg`, `canned.svg` |
| 69 | `tomato-puree.svg` | Tomato puree | Direct | A squeezed tube of concentrate with a red label and a small red dollop. | `pasta-sauce.svg` |
| 70 | `black-olives.svg` | Black olives | Direct | A small round bowl of glossy black olives, each with a white highlight. | `olives.svg` |
| 71 *(optional)* | `tinned-tuna.svg` | Tuna in brine, Tuna in oil | Direct | An open tin with pale-pink tuna chunks. | `tuna.svg`, `canned.svg` |

## 6. Unchanged (correct as is)

- **Same item, different storage:**
  - Fresh and frozen variants: Blueberries, Raspberries, Strawberries, Brussel sprouts, Salmon and Ray fish.
  - Garlic and Garlic (chopped).
- **Same item, different cut or form:**
  - Chicken (whole), raw and cooked.
  - The 3 Chicken thighs variants.
  - Salt and Fine salt, and Nutmeg and Ground nutmeg.
- **Same item, different type:**
  - Pumpkin and Hokkaido pumpkin.
  - Kidney beans and Red beans.
  - Spinach leaves and Spinach with garlic.
- **Regular onion:** Onion (diced) keeps `onion.svg`, which it no longer shares.
- **Plain flour:** keeps `flour.svg`, which it no longer shares with any other flour.
- **Everything else:** all other ingredients already have their own matching original icon.

## 7. Replace non-original icons

Replacements keep the same filename, so no DB change is needed. The exception is the splits in 7.3.

### 7.1 Food: priority 1 (clearly weaker than the originals)

| # | File | Used by | What to draw | Issue now |
|---|---|---|---|---|
| 72 | `tropical-fruit-mix.svg` | Tropical fruit mix | A small cluster of a mango cube, a pineapple chunk, a papaya slice and a passion-fruit half. | The fruit can't be identified. |
| 73 | `jelly-powder.svg` | Jelly powder (light) | A small paper sachet with a red jelly motif, torn open with red-pink powder spilling. | It reads as a generic packet. |
| 74 | `nori-sheet.svg` | Nori sheet | Two slightly overlapping, square, dark-green nori sheets with a fine grid texture. | It's flat and lacks detail. |
| 75 | `protein-bar.svg` | Protein bar | A bar in a half-opened wrapper, showing a chocolate-coated bar with a nutty texture. | It's close to a chocolate bar. |
| 76 | `italian-pepper.svg` | Italian pepper (colour mix) | Three long, curved Italian peppers in red, yellow and green, overlapping, with green stems and white highlights. | The shapes are thin and simple. |
| 77 | `red-italian-pepper.svg` | Red Italian pepper | One long, curved red Italian pepper with a green stem and white highlights, in the same detail level as `pepper-red.svg`. | The shape is thin and simple. |
| 78 | `green-italian-pepper.svg` | Green Italian pepper | The same as #77, but green. | The shape is thin and simple. |
| 79 | `yellow-italian-pepper.svg` | Yellow Italian Pepper | The same as #77, but yellow. | The shape is thin and simple. |

### 7.2 Food: priority 2 (acceptable, redo for consistency)

| # | File | Used by | What to draw |
|---|---|---|---|
| 80 | `capers.svg` | Capers | A small jar or bowl of olive-green capers, with a few loose ones. |
| 81 | `chocolate-chips.svg` | Chocolate chips | A small heap of dark-brown teardrop chocolate chips with white highlights. |
| 82 | `espresso.svg` | Espresso | A small espresso cup on a saucer, with a crema top and a steam swirl. |
| 83 | `instant-coffee.svg` | Instant coffee (granules) | A glass jar of dark-brown coffee granules with a brown lid, and a spoon of granules. |
| 84 | `ice-cream-lolly.svg` | Ice cream lolly | A chocolate-dipped vanilla ice cream on a stick, with a bite missing. |
| 85 | `sorbet-lolly.svg` | Sorbet lolly | A two-tone red-and-pink fruit sorbet lolly on a stick, with a glossy surface. |
| 86 | `jelly.svg` | Jelly (light) | A wobbly red jelly dome on a small plate, with white highlights. |
| 87 | `pancake-mix.svg` | Pancake mix | A paper bag or box with a pancake-stack motif and a small heap of pale mix. |
| 88 | `protein-powder.svg` | Protein powder | A tub with a scoop of pale powder and a plus or dumbbell motif on the label. |
| 89 | `pudding.svg` | Pudding | A caramel flan on a small plate, with caramel running down the sides. |
| 90 | `tofu-quiche.svg` | Tofu quiche | A slice of quiche with a golden crust and a pale filling with green flecks. |

### 7.3 Household items (no prod ingredient uses these yet)

These have no original household reference, so take the style from the packaging sheet.

- **Recommended splits:** under the "own icon per product" rule, two combined files become four.
  - `shower-gel-shampoo.svg` → `shower-gel.svg` and `shampoo.svg`
  - `cleaning-tablets.svg` → `dishwasher-tablets.svg` and `washing-machine-tablets.svg`
- **When the household feature lands:** it assigns the four new files, and the two combined files are deleted.

| # | File | Item | What to draw |
|---|---|---|---|
| 91 | `toothpaste.svg` | Toothpaste | A squeezed tube with its cap off, a pale label with a mint stripe, and a small white-and-mint dollop at the nozzle. |
| 92 | `aluminium-foil.svg` | Aluminium foil | A long box with a serrated edge, with a silver foil roll partly pulled out and crinkle highlights. |
| 93 | `freezer-bags.svg` | Freezer bags | Two clear, overlapping zip bags with blue zip strips, a fine contour and a small snowflake motif. |
| 94 | `baking-paper.svg` | Baking paper | A long box with a cream-beige parchment roll partly unrolled, with a slight curl at the end. |
| 95 | `dishwasher-salt.svg` | Dishwasher salt | A bag of coarse white salt crystals with a plate motif and a few loose crystals. It may carry the label "SALT". |
| 96 | `kitchen-paper.svg` | Kitchen paper | An upright kitchen roll with dashed perforation lines and one sheet slightly unrolled. |
| 97 | `toilet-paper.svg` | Toilet paper | Two stacked toilet rolls, with a sheet hanging from the top roll and a fine contour. |
| 98 | `mouthwash.svg` | Mouthwash | A bottle of mint-blue liquid with a measuring-cup cap and a white highlight. |
| 99 | `hand-soap.svg` | Hand soap | A pump dispenser of soft pink liquid soap with a few bubbles. |
| 100 | `flossing-sticks.svg` | Flossing sticks | Three Y-shaped floss picks in pastel colours, fanned out. |
| 101 | `shower-gel.svg` | Shower gel | A squeezable bottle standing upside down on its flip cap, with soft blue gel and a few bubbles. |
| 102 | `shampoo.svg` | Shampoo | A taller bottle with a flip cap, peach-yellow liquid and a few bubbles. It must look different from #101. |
| 103 | `deodorant.svg` | Deodorant | A roll-on deodorant bottle, white with a pastel cap, a visible roller ball and a fine contour. |
| 104 | `dishwasher-tablets.svg` | Dishwasher tablets | Two rectangular layered tablets, blue and white with a red ball, one half-unwrapped from its film. |
| 105 | `washing-machine-tablets.svg` | Washing machine tablets | Two squishy gel laundry pods with swirled blue, green and white compartments. |
| 106 | `dish-soap.svg` | Dish soap | A squeeze bottle of green washing-up liquid with bubbles and a yellow sponge beside it. |
| 107 | `cleaning-product.svg` | General cleaning product | A trigger spray bottle with a pale label and a small mist of droplets from the nozzle. |

## 8. Acceptance checks

1. **Valid files:** each SVG passes `xmllint --noout` and renders clearly at 24px and 150px.
2. **Distinct:** each new icon is visually distinct from every file in its "Must differ from" column.
3. **Matching style:** in a side-by-side render with the originals, each icon is indistinguishable in style. Line weight, detail, colour and proportion all match.
4. **Flour siblings:** the flour bags (#13, #14, #15, #17, #108, #109 and #110) sit beside `flour.svg` as clear siblings, with the same sack and a different emblem. All 8 flour and starch bags read as different at 24px.
5. **Onions:** `onion.svg`, `white-onion.svg` and `red-onion.svg` read as clearly different at 24px.
6. **Shower and tablet pairs:** the split pairs (#101 and #102, #104 and #105) read as clearly different products.
7. **Text:** any text is a single generic hand-lettered word or letter, with no brands.
8. **DB updates:** the `UPDATE` touches only the rows listed in sections 4 and 5, on the prod DB (`ep-icy-bird`), and runs only after the artwork is approved.
