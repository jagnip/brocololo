# Building with Turniply

Start here whenever adding a screen, changing a component or reviewing interface work. The design system preserves the app's existing rose/slate palette, Geist body text, Quicksand titles and responsive shell. It does not standardize business behavior as a side effect of styling.

## Reference map

| Need | Source |
| --- | --- |
| Approved tokens and design rules | [DESIGN.md](../DESIGN.md) |
| Component choice, examples and restrictions | [Component catalog](design-system-components.md) |
| Navigation, forms, selection, feedback and task layouts | [Pattern catalog](design-system-patterns.md) |
| Machine-readable component contracts | [design-system/index.ts](../design-system/index.ts) and adjacent metadata |
| Generated runtime theme | [app/theme.generated.css](../app/theme.generated.css), never edited by hand |
| Audit and unresolved inconsistencies | [Design-system review](design-system-review.md) |
| Enforcement, baseline and static-analysis limits | [Enforcement guide](../scripts/ds-enforcement.md) |

## Build workflow

1. Identify the task and route owner. Read the relevant existing product pattern before laying out the screen. Configure the shared header and actions instead of building parallel chrome.
2. Find the existing composition, then its primitives. Use the component catalog's real examples and metadata. Button asChild with Link is valid; native accessible tables and native checkbox labels are valid too.
3. Use semantic roles and existing type presets. Choose tokens by purpose rather than copying colors from another screen. Callers control outer layout; component variants control appearance. Named exceptions apply only to their documented composition.
4. Resolve uncovered decisions before implementing them. Ask about a new role, component or disputed pattern. An `unresolved` entry is not an approved default. Do not invent label-length limits, overlay rules or a unified selection model.
5. Implement the task's relevant states: initial loading, pending, disabled, empty, invalid/error, success and recovery. Preserve field values on recoverable failures. Never infer persistence success only because a spinner stopped.
6. Verify desktop, intermediate widths and mobile, including keyboard and touch. Check long names, missing images, large households, empty data and wrapped controls. Selected state and hover are separate; focus rings must remain visible.
7. Run the checks below. Fix new findings instead of enlarging the baseline or copying a legacy exception. Explain any blocked visual or authenticated test explicitly.

## Commands

```bash
npm run design:check
npm run lint-dev && npm run typecheck
npm run design:check -- --ci
```

Run the changed feature's focused tests as well. The design validator checks token and component-policy drift; it does not prove accessibility, responsive fit, correct saves or good visual hierarchy.

The validator only scans `app`, `components`, `src`, `lib` and `hooks`. It skips any path containing a `ui`, `proto`, `tests`, `__test__`, `__tests__`, `__test-view__` or `__test-e2e__` folder, plus `*.test.*`, `*.spec.*` and `*.stories.*` files. A clean run therefore says nothing about code under `app/(main)/proto/`. Keep prototype routes thin and put any component that might ship in its feature folder under `components/`, where it is checked.

After an approved token change:

```bash
npm run design:theme
npm run design:check
```

The generator reads the JSON-compatible YAML frontmatter in DESIGN.md. Edit values there, not in generated CSS. A stale or missing generated theme always fails, even when existing styling debt is baselined.

## Evolving the system

- Reuse comes before abstraction. An existing feature-specific composition can be the right reuse point; it need not become a generic primitive.
- Base files in components/ui remain unchanged by ordinary feature work. Metadata lives separately in design-system so contracts do not require editing vendor primitives.
- Add an exception only after approval, at its narrow source/export boundary, with its reason and approved alternative. A one-off legacy restyle is not a system-wide permission.
- Update the token/contract/pattern source in the same change as the approved decision. Historical specs and audit snapshots are evidence, not competing runtime authorities.
- Baselines record existing debt by source text and count, not line number. Successful local validation reduces the baseline when old debt is removed. Include that reduction with the fix; CI rejects stale baseline counts.
- `design:baseline` initializes the debt ledger; it is not a way to approve new violations. It refuses to replace a populated baseline.

## Current limits

The initial baseline contains 747 findings in 598 entries. Most concern caller restyling (558 metadata findings), arbitrary values (170) and forwarded/wrapper restyling (10). Some inherited arbitrary values are intentional layouts; review them before changing a contract. Do not mechanically rewrite safe-area expressions or approved compositions to make a count smaller.

Claude Code has a post-edit hook for Edit/MultiEdit/Write. Shell writes and OpenCode apply_patch are not automatically covered. Agents using those tools must run the commands above. CI is configured for pull requests, but a local passing run is not evidence that hosted CI has run.

Direct component contracts are import-aware. Runtime-built classes, arbitrary prop spreads and some wrapper forwarding are not completely analyzed. See the enforcement guide before treating a finding or a clean scan as proof.

The controlled Button/Input/Badge restyle probes produced diagnostics. A full fresh-agent drift screen was not validated: the isolated agent requested product decisions and produced no screen. This is not a clean drift-test pass.

The audit leaves mobile bulk-action unification, draft navigation, overlay taxonomy, form parity, autosave outcomes and several accessibility fixes open. The system documents these differences instead of making unapproved product decisions.

## Prompt for the next build

> Build this using the Turniply design system. Start with DESIGN.md and docs/design-system-build.md. Reuse the documented components and product patterns, ask about unresolved decisions, and finish with design:check, focused tests, lint and typecheck. Report any visual checks you could not perform.
