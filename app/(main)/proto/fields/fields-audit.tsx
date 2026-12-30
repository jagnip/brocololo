"use client";

// PROTOTYPE — renders every field-shaped control and measures what the browser actually paints.
// Values that differ from the most common one are flagged. Delete with /proto.
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { RefreshCw } from "lucide-react";
import { TopbarConfigController } from "@/components/topbar-config";
import { Button } from "@/components/ui/button";
import { DataToggle, useDataState } from "../_shared/data-toggle";
import { SPECIMENS, type Specimen } from "./specimens";

const FIX_STATES = [
  { value: "current", label: "Current" },
  { value: "proposed", label: "Proposed" },
  { value: "strong", label: "Proposed · visible focus" },
] as const;

const ROLE_ORDER: Specimen["role"][] = ["entry", "choice", "inline", "button"];
const ROLE_NAMES: Record<Specimen["role"], string> = {
  entry: "Entry · you type the value",
  choice: "Choice · you pick the value",
  inline: "Inline · compact field in a dense row",
  button: "Button · an action, not a field",
};

/*
 * The proposal as one stylesheet: every field shell gets the same surface, border, text and focus,
 * whatever primitive renders it. Unlayered CSS beats Tailwind's utilities layer, so this previews the
 * change without editing components/ui. Shells are tagged at runtime with data-proto-shell=<role>.
 */
const P =
  ":is([data-fields=proposed],[data-fields=strong]) [data-proto-shell]:not([data-proto-shell=button])";
const PROPOSED_CSS = `
${P} { background-color: var(--card); font-size: 0.875rem; line-height: 1.25rem; font-weight: 400; }
${P}:not(.border-ring) { border-color: var(--input); }
${P}:not([data-proto-multiline]) { height: 2.25rem; }
${P}[data-proto-shell=inline]:not([data-proto-multiline]) { height: 2rem; }
${P}[data-proto-multiline] { min-height: 2.25rem; }
${P} :is(input, textarea, button, [data-slot=select-value]) { font-size: inherit; line-height: inherit; font-weight: inherit; }
${P}.text-secondary-foreground { color: var(--foreground); }
${P}:hover { background-color: var(--card); }
${P}:not(.border-ring):hover { border-color: var(--input); }
${P} :is(input, textarea, button):focus-visible { outline: none; box-shadow: none; }
${P}:is(:focus-visible, :has(:focus-visible)) {
  outline: none;
  border-color: var(--ring);
  box-shadow: 0 0 0 3px color-mix(in oklch, var(--ring) 50%, transparent), var(--tw-shadow, 0 0 #0000);
}
[data-fields=strong] [data-proto-shell]:not([data-proto-shell=button]):is(:focus-visible, :has(:focus-visible)) {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px color-mix(in oklch, var(--primary) 25%, transparent), var(--tw-shadow, 0 0 #0000);
}
@media (pointer: coarse) {
  ${P} { font-size: 1rem; line-height: 1.5rem; }
  ${P}:not([data-proto-multiline]), ${P}[data-proto-shell=inline]:not([data-proto-multiline]) { height: 2.75rem; }
  ${P}[data-proto-multiline] { min-height: 2.75rem; }
}
`;

/** Tag each specimen's shell with its role so the proposal stylesheet and the readout can find it. */
function tagShells() {
  for (const cell of Array.from(
    document.querySelectorAll<HTMLElement>("[data-proto-cell]"),
  )) {
    const selector = cell.dataset.shell;
    const shell = selector
      ? cell.querySelector<HTMLElement>(selector)
      : findShell(cell);
    if (!shell) continue;
    shell.dataset.protoShell = cell.dataset.role;
    if (cell.dataset.multiline) shell.dataset.protoMultiline = "true";
  }
}

/** Wrapper that carries a specimen's role and shell hints into the DOM. */
function Cell({
  specimen,
  children,
  cellRef,
}: {
  specimen: Specimen;
  children: React.ReactNode;
  cellRef?: (el: HTMLDivElement | null) => void;
}) {
  return (
    <div
      ref={cellRef}
      data-proto-cell
      data-role={specimen.role}
      data-shell={specimen.shell}
      data-multiline={specimen.multiline ? "true" : undefined}
      className="min-w-0"
    >
      {children}
    </div>
  );
}

const TOKENS = [
  "foreground",
  "muted-foreground",
  "secondary-foreground",
  "accent-foreground",
  "primary",
  "card",
  "sidebar",
  "background",
  "muted",
  "accent",
  "border",
  "input",
  "ring",
] as const;

type Reading = {
  height: string;
  radius: string;
  bg: string;
  border: string;
  fontSize: string;
  weight: string;
  color: string;
  inset: string;
};

const COLUMNS: { key: keyof Reading; label: string }[] = [
  { key: "height", label: "Height" },
  { key: "fontSize", label: "Text size" },
  { key: "weight", label: "Weight" },
  { key: "color", label: "Text colour" },
  { key: "bg", label: "Surface" },
  { key: "border", label: "Border" },
  { key: "radius", label: "Radius" },
  { key: "inset", label: "Text inset" },
];

/** Resolve every colour token to the browser's computed string, so readings can show token names. */
function readTokenMap(): Map<string, string> {
  const probe = document.createElement("span");
  document.body.appendChild(probe);
  const map = new Map<string, string>();
  for (const token of TOKENS) {
    probe.style.color = `var(--${token})`;
    const value = getComputedStyle(probe).color;
    if (!map.has(value)) map.set(value, token);
  }
  probe.remove();
  return map;
}

function named(value: string, tokens: Map<string, string>) {
  if (value === "rgba(0, 0, 0, 0)" || value === "transparent")
    return "transparent";
  return tokens.get(value) ?? value.replace(/\s+/g, " ");
}

/** The field shell: the first element (breadth-first) with a visible border and field height. */
function findShell(cell: HTMLElement): HTMLElement | null {
  const queue: HTMLElement[] = [
    ...(Array.from(cell.children) as HTMLElement[]),
  ];
  while (queue.length) {
    const el = queue.shift()!;
    const cs = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    if (
      parseFloat(cs.borderTopWidth) > 0 &&
      rect.height >= 28 &&
      rect.width >= 60
    )
      return el;
    queue.push(...(Array.from(el.children) as HTMLElement[]));
  }
  return null;
}

/** The text the user reads: an input's placeholder/value, else the first element with its own text. */
function findText(
  shell: HTMLElement,
): { el: HTMLElement; placeholder: boolean } | null {
  const field = shell.matches("input,textarea")
    ? shell
    : shell.querySelector<HTMLInputElement>(
        "input:not([type=hidden]),textarea",
      );
  if (field && field.getBoundingClientRect().width > 20) {
    const value = (field as HTMLInputElement).value;
    return { el: field as HTMLElement, placeholder: !value };
  }
  const walker = document.createTreeWalker(shell, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    if (
      node.textContent?.trim() &&
      node.parentElement &&
      node.parentElement.getBoundingClientRect().width > 0
    ) {
      return { el: node.parentElement, placeholder: false };
    }
    node = walker.nextNode();
  }
  return null;
}

function measure(
  cell: HTMLElement,
  tokens: Map<string, string>,
): Reading | null {
  const shell =
    cell.querySelector<HTMLElement>("[data-proto-shell]") ?? findShell(cell);
  if (!shell) return null;
  const cs = getComputedStyle(shell);
  const text = findText(shell);
  const tcs = text
    ? getComputedStyle(text.el, text.placeholder ? "::placeholder" : undefined)
    : null;
  const shellRect = shell.getBoundingClientRect();
  let inset = "—";
  if (text) {
    const range = document.createRange();
    if (text.el.matches("input,textarea")) {
      inset = `${Math.round(text.el.getBoundingClientRect().left - shellRect.left + parseFloat(getComputedStyle(text.el).paddingLeft))}px`;
    } else {
      range.selectNodeContents(text.el);
      inset = `${Math.round(range.getBoundingClientRect().left - shellRect.left)}px`;
    }
  }
  return {
    height: `${Math.round(shellRect.height)}px`,
    radius: cs.borderTopLeftRadius,
    bg: named(cs.backgroundColor, tokens),
    border: named(cs.borderTopColor, tokens),
    fontSize: tcs ? tcs.fontSize : "—",
    weight: tcs ? tcs.fontWeight : "—",
    color: tcs ? named(tcs.color, tokens) : "—",
    inset,
  };
}

function mode(values: string[]) {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
}

type Row = {
  specimen: Specimen;
  state: "empty" | "filled";
  reading: Reading | null;
};

export function FieldsAudit() {
  const cells = useRef(new Map<string, HTMLElement>());
  const [rows, setRows] = useState<Row[]>([]);
  const [env, setEnv] = useState("");

  const fix = useDataState("fix", "current");

  const run = useCallback(() => {
    tagShells();
    const tokens = readTokenMap();
    const next: Row[] = [];
    for (const specimen of SPECIMENS) {
      for (const state of ["empty", "filled"] as const) {
        const cell = cells.current.get(`${specimen.id}:${state}`);
        next.push({
          specimen,
          state,
          reading: cell ? measure(cell, tokens) : null,
        });
      }
    }
    setRows(next);
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    setEnv(
      `${coarse ? "Touch (pointer: coarse)" : "Mouse / trackpad (pointer: fine)"} · ${window.innerWidth}px wide`,
    );
  }, []);

  useLayoutEffect(() => {
    // Fonts and portals settle after first paint; measure twice.
    const t1 = window.setTimeout(run, 50);
    const t2 = window.setTimeout(run, 800);
    window.addEventListener("resize", run);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener("resize", run);
    };
  }, [run]);

  useEffect(() => {
    document.fonts?.ready.then(run);
  }, [run]);

  useEffect(() => {
    const t = window.setTimeout(run, 0);
    return () => window.clearTimeout(t);
  }, [fix, run]);

  // The most common value per role, state and column is the de-facto standard; anything else is flagged.
  const standard = (
    role: Specimen["role"],
    state: Row["state"],
    key: keyof Reading,
  ) =>
    mode(
      rows
        .filter(
          (r) => r.specimen.role === role && r.state === state && r.reading,
        )
        .map((r) => r.reading![key]),
    );

  return (
    <>
      <TopbarConfigController
        config={{
          breadcrumbs: [{ label: "Prototype" }, { label: "Fields audit" }],
          actions: [],
        }}
      />
      <style>{PROPOSED_CSS}</style>
      <div data-fields={fix} className="page-container space-y-8 py-8 pb-32">
        <section className="space-y-3" aria-labelledby="fields-roles">
          <h2 id="fields-roles" className="type-label text-muted-foreground">
            Proposed rules by role
          </h2>
          <div className="overflow-x-auto rounded-md border border-border bg-card">
            <table className="w-full min-w-max border-collapse text-left type-caption">
              <thead>
                <tr className="border-b border-border">
                  {[
                    "Role",
                    "Used for",
                    "Height",
                    "Text",
                    "Value",
                    "Placeholder",
                    "Focus",
                    "Hover",
                  ].map((h) => (
                    <th key={h} className="px-3 py-2 type-overline">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-foreground">
                <tr className="border-b border-border">
                  <td className="px-3 py-1.5">Entry</td>
                  <td className="px-3 py-1.5">
                    Input, Textarea, TextField, Search, stepper input
                  </td>
                  <td className="px-3 py-1.5 tabular-nums">
                    36px · 44px touch
                  </td>
                  <td className="px-3 py-1.5 tabular-nums" rowSpan={3}>
                    14px · 16px touch
                  </td>
                  <td className="px-3 py-1.5" rowSpan={3}>
                    Regular, foreground
                  </td>
                  <td className="px-3 py-1.5" rowSpan={3}>
                    Regular, muted
                  </td>
                  <td className="px-3 py-1.5" rowSpan={3}>
                    One ring on the shell
                  </td>
                  <td className="px-3 py-1.5" rowSpan={3}>
                    None
                  </td>
                </tr>
                <tr className="border-b border-border">
                  <td className="px-3 py-1.5">Choice</td>
                  <td className="px-3 py-1.5">
                    Select, SearchableSelect, menu triggers, dates,
                    multi-selects
                  </td>
                  <td className="px-3 py-1.5 tabular-nums">
                    36px · 44px touch
                  </td>
                </tr>
                <tr className="border-b border-border">
                  <td className="px-3 py-1.5">Inline</td>
                  <td className="px-3 py-1.5">sm Input and Select, calories</td>
                  <td className="px-3 py-1.5 tabular-nums">
                    32px · 44px touch
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-1.5">Button</td>
                  <td className="px-3 py-1.5">Audience count</td>
                  <td className="px-3 py-1.5 text-muted-foreground" colSpan={6}>
                    Keeps Button rules: it sits among card actions, not in a
                    form
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3" aria-labelledby="fields-row-test">
          <h2 id="fields-row-test" className="type-label text-muted-foreground">
            One row, as on Groceries
          </h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {SPECIMENS.filter((s) =>
              ["layout-trigger", "searchable", "search"].includes(s.id),
            ).map((s) => (
              <Cell key={s.id} specimen={s}>
                {s.filled}
              </Cell>
            ))}
          </div>
        </section>

        <section className="space-y-3" aria-labelledby="fields-readout">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="fields-readout"
              className="type-label text-muted-foreground"
            >
              What the browser paints · {env}
            </h2>
            <Button variant="outline" onClick={run}>
              <RefreshCw aria-hidden />
              Measure again
            </Button>
          </div>
          <p className="type-caption text-muted-foreground">
            Flagged values differ from the most common value for that role and
            state. Text colour reads the placeholder when empty.
          </p>
          <div className="overflow-x-auto rounded-md border border-border bg-card">
            <table className="w-full min-w-max border-collapse text-left type-caption">
              <thead>
                <tr className="border-b border-border">
                  <th className="px-3 py-2 type-overline">Control</th>
                  <th className="px-3 py-2 type-overline">State</th>
                  {COLUMNS.map((c) => (
                    <th key={c.key} className="px-3 py-2 type-overline">
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROLE_ORDER.flatMap((role) => [
                  <tr key={role} className="border-b border-border bg-muted/40">
                    <td
                      colSpan={COLUMNS.length + 2}
                      className="px-3 py-1.5 type-overline"
                    >
                      {ROLE_NAMES[role]}
                    </td>
                  </tr>,
                  ...rows
                    .filter((r) => r.specimen.role === role)
                    .map(({ specimen, state, reading }) => (
                      <tr
                        key={`${specimen.id}:${state}`}
                        className="border-b border-border last:border-0"
                      >
                        <td className="px-3 py-1.5 text-foreground">
                          {state === "empty" ? specimen.name : ""}
                        </td>
                        <td className="px-3 py-1.5 text-muted-foreground">
                          {state}
                        </td>
                        {COLUMNS.map((c) => {
                          const value = reading?.[c.key] ?? "—";
                          const off =
                            reading &&
                            role !== "button" &&
                            value !== standard(role, state, c.key);
                          return (
                            <td
                              key={c.key}
                              data-off={off ? "true" : undefined}
                              className="px-3 py-1.5 tabular-nums text-foreground data-[off=true]:bg-destructive/10 data-[off=true]:font-semibold data-[off=true]:text-destructive"
                            >
                              {value}
                            </td>
                          );
                        })}
                      </tr>
                    )),
                ])}
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4" aria-labelledby="fields-specimens">
          <h2
            id="fields-specimens"
            className="type-label text-muted-foreground"
          >
            Every control, empty and filled
          </h2>
          <ul className="flex flex-col gap-item">
            {SPECIMENS.map((s) => (
              <li
                key={s.id}
                className="flex flex-col gap-3 rounded-md border border-border bg-card p-nest"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                  <span className="type-title text-foreground">{s.name}</span>
                  <span className="type-caption text-muted-foreground">
                    {s.source}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(["empty", "filled"] as const).map((state) => (
                    <div key={state} className="flex min-w-0 flex-col gap-1">
                      <span className="type-overline">{state}</span>
                      <Cell
                        specimen={s}
                        cellRef={(el) => {
                          if (el) cells.current.set(`${s.id}:${state}`, el);
                        }}
                      >
                        {s[state]}
                      </Cell>
                    </div>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <DataToggle states={FIX_STATES} param="fix" label="Field styles" />
    </>
  );
}
