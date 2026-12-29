# Design Enforcement

`npm run design:check` runs the dedicated `eslint.design.config.mjs`, metadata
contracts and theme checks. Ordinary `lint` and `lint-dev` retain all existing
behavior. No ESLint bulk suppressions are needed: `ds-baseline.json` is the only
design-debt ledger. CI must run both ordinary lint and `design:check -- --ci`.

`design:baseline` explicitly initializes a missing/empty ledger. It refuses to
replace a populated ledger. Normal successful local checks only decrease counts.
CI is read-only and rejects both increases and stale entries. Hook checks only
decrease the edited file's entries. Theme drift, metadata errors, linter failures
and ordinary lint errors are never baselineable.

## Policy Ownership

Metadata is authoritative for recognized direct component imports (including
renamed, namespace and declared default imports), their classes, style keys and
source-scoped exceptions. The plugin's `no-restyle` contract format does not
support the metadata's regular expressions or source-scoped exceptions. Its
overlapping findings on those root class attributes are replaced by metadata
results, including when metadata permits a class. Raw-color/arbitrary-value
diagnostics replace overlapping ownership diagnostics for the same utility.

The plugin still checks forwarded class props and wrappers. Its wrapper tracing
does not expose the target/source-scoped metadata identity through its public
diagnostic API. Those findings use its layout policy, not metadata exceptions.
In particular, nested props such as `inputProps.className` and `badgeClassName`
are not certified by metadata root permissions. This is a known unsupported
integration boundary, not an additional approved ban or a reason to widen the
metadata contract. Review a finding at that boundary before changing policy.

## Static Analysis Boundaries

The metadata pass understands local bindings, conditionals, logical expressions,
arrays, class helper arguments, object class keys, statically resolvable template
strings/concatenations and style object spreads. It does not execute functions,
resolve arbitrary runtime values, expand component prop spreads or trace imports
through arbitrary barrels. The plugin independently traces supported wrappers
and re-exports. Unknown dynamic class fragments are not guessed into utilities.
No claim of complete dynamic styling coverage is made.

Custom properties and variable shorthand are checked against DESIGN declarations
and referenced theme aliases. Named token utilities are checked by Tailwind using
its own default theme, the generated theme and local globals, not a second scale
allowlist. Arbitrary selectors are not arbitrary values. No deprecated tokens or
numeric component limits are invented; the current metadata has no numeric limits.

## Scanned Paths

`isUI` in `scripts/ds-validate.ts` limits validation to CSS and JS/TS files under
`app`, `components`, `src`, `lib` and `hooks`. It excludes any path segment named
`ui`, `proto`, `tests`, `__test__`, `__tests__`, `__test-view__` or `__test-e2e__`,
plus test, spec and stories files, `.d.ts` files and the generated theme.
Prototype routes under `app/(main)/proto/` are therefore never validated, not
even by the post-edit hook. Shippable components belong outside `proto/`.

## Agent Hooks

Claude Code's Edit/MultiEdit/Write post-tool hook reads `tool_input.file_path`,
skips excluded/non-UI paths and exits 2 on validation failures. It runs ESLint and
the theme check for UI edits, even if the finding ledger covers existing debt.
The hook does not cover shell writes or tools with a different payload (including
OpenCode's apply_patch). Other agents must run `npm run design:check` explicitly;
automatic post-edit enforcement for those agents remains partial.
