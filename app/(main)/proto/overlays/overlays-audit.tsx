"use client";

// PROTOTYPE — opens every slideout in turn, measures what the browser paints, and flags each value
// that differs from the proposed spec for its role and form. Delete with /proto.
import { useCallback, useState } from "react";
import { Play } from "lucide-react";
import { TopbarConfigController } from "@/components/topbar-config";
import { Button } from "@/components/ui/button";
import { DataToggle, useDataState } from "../_shared/data-toggle";
import { OVERLAY_SPECIMENS, type Fix, type OverlaySpecimen, type Role } from "./specimens";

const FIX_STATES = [
  { value: "current", label: "Current" },
  { value: "proposed", label: "Proposed" },
] as const;

const TOKENS = ["foreground", "muted-foreground", "secondary-foreground", "sidebar-foreground", "background", "card", "sidebar", "popover", "muted"] as const;

type Reading = {
  primitive: string;
  width: string;
  handle: string;
  title: string;
  titleColour: string;
  description: string;
  close: string;
  separator: string;
  inset: string;
  footer: string;
  surface: string;
  motion: string;
};

const COLUMNS: { key: keyof Reading; label: string }[] = [
  { key: "primitive", label: "Primitive · edge" },
  { key: "width", label: "Width" },
  { key: "handle", label: "Drag handle" },
  { key: "title", label: "Title" },
  { key: "titleColour", label: "Title colour" },
  { key: "description", label: "Description" },
  { key: "close", label: "Close" },
  { key: "separator", label: "Header separator" },
  { key: "inset", label: "Title inset" },
  { key: "footer", label: "Footer" },
  { key: "surface", label: "Surface" },
  { key: "motion", label: "Enter motion" },
];

const ROLE_NAMES: Record<Role, string> = {
  task: "Task panel · do something, then come back",
  menu: "Menu · pick one action",
  navigation: "Navigation · primitive-owned",
  dialog: "Dialog · reference only, not in this fix",
};
const ROLE_ORDER: Role[] = ["task", "menu", "navigation", "dialog"];

/** The proposal, per role and form. Missing keys aren't specified and never flag. */
function spec(role: Role, form: OverlaySpecimen["form"], coarse: boolean): Partial<Reading> {
  const close = coarse ? "44×44" : "32×32";
  if (role === "task" && form === "phone")
    return { primitive: "Drawer · bottom", handle: "Yes", title: "16px · 600 · Quicksand", titleColour: "foreground", description: "Screen reader only", close, separator: "Yes", inset: "16px" };
  if (role === "task")
    return { primitive: "Sheet · right", width: "448px", handle: "No", title: "20px · 700 · Quicksand", titleColour: "foreground", description: "12px · muted-foreground", close, separator: "Yes", inset: "16px" };
  if (role === "menu")
    return { primitive: "Drawer · bottom", handle: "Yes", title: "14px · 600 · Geist", titleColour: "muted-foreground", close: "None", separator: "No", inset: "16px" };
  return {};
}

function tokenMap() {
  const probe = document.createElement("span");
  document.body.appendChild(probe);
  const map = new Map<string, string>();
  for (const t of TOKENS) {
    probe.style.color = `var(--${t})`;
    const v = getComputedStyle(probe).color;
    if (!map.has(v)) map.set(v, t);
  }
  probe.remove();
  return map;
}

const named = (v: string, tokens: Map<string, string>) => (v === "rgba(0, 0, 0, 0)" ? "transparent" : (tokens.get(v) ?? v));
const px = (n: number) => `${Math.round(n)}px`;
const family = (f: string) => (/quicksand/i.test(f) ? "Quicksand" : /geist/i.test(f) ? "Geist" : f.split(",")[0]);
const ms = (s: string) => `${Math.round(parseFloat(s) * (s.endsWith("ms") ? 1 : 1000))}ms`;
const easing = (e: string) =>
  e === "cubic-bezier(0.32, 0.72, 0, 1)" ? "Vaul curve" : e === "cubic-bezier(0.4, 0, 0.2, 1)" ? "ease-in-out" : e;
const srOnly = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.width <= 1 || r.height <= 1 || getComputedStyle(el).clip === "rect(0px, 0px, 0px, 0px)";
};

function measureOpen(tokens: Map<string, string>): Reading | null {
  const all = document.querySelectorAll<HTMLElement>(
    ":is([data-slot=sheet-content],[data-slot=drawer-content],[data-slot=dialog-content],[data-slot=alert-dialog-content])[data-state=open]",
  );
  const content = all[all.length - 1];
  if (!content) return null;
  const slot = content.dataset.slot!;
  const cs = getComputedStyle(content);
  const rect = content.getBoundingClientRect();
  const kind = slot.replace("-content", "");
  const primitiveName = kind === "sheet" ? "Sheet" : kind === "drawer" ? "Drawer" : kind === "dialog" ? "Dialog" : "AlertDialog";
  let edge = "centre";
  if (kind === "drawer") edge = content.dataset.vaulDrawerDirection ?? "bottom";
  else if (kind === "sheet") {
    const fullW = rect.width >= window.innerWidth - 2;
    edge = fullW ? (rect.top <= 1 ? "top" : "bottom") : rect.left <= 1 ? "left" : "right";
  }

  const title = content.querySelector<HTMLElement>(`[data-slot=${kind}-title]`);
  const description = content.querySelector<HTMLElement>(`[data-slot=${kind}-description]`);
  const footer = content.querySelector<HTMLElement>(`[data-slot=${kind}-footer]`);
  const header = content.querySelector<HTMLElement>(`[data-slot=${kind}-header]`);
  const close = Array.from(content.querySelectorAll("button")).find(
    (b) => (b.getAttribute("aria-label") === "Close" || b.textContent?.trim() === "Close") && b.getBoundingClientRect().width > 0,
  );
  const first = content.firstElementChild as HTMLElement | null;
  const hasHandle = kind === "drawer" && first != null && getComputedStyle(first).display !== "none" && first.getBoundingClientRect().height <= 8;

  const tcs = title ? getComputedStyle(title) : null;
  const visibleTitle = title && !srOnly(title);
  const dcs = description ? getComputedStyle(description) : null;
  const anim = cs.animationName !== "none" && parseFloat(cs.animationDuration) > 0;

  return {
    primitive: `${primitiveName} · ${edge}`,
    width: rect.width >= window.innerWidth - 2 ? "Full" : px(rect.width),
    handle: hasHandle ? "Yes" : "No",
    title: tcs && visibleTitle ? `${tcs.fontSize} · ${tcs.fontWeight} · ${family(tcs.fontFamily)}` : "Screen reader only",
    titleColour: tcs && visibleTitle ? named(tcs.color, tokens) : "—",
    description: !description ? "None" : srOnly(description) ? "Screen reader only" : `${dcs!.fontSize} · ${named(dcs!.color, tokens)}`,
    close: close ? `${Math.round(close.getBoundingClientRect().width)}×${Math.round(close.getBoundingClientRect().height)}` : "None",
    separator: header && !srOnly(header) && parseFloat(getComputedStyle(header).borderBottomWidth) > 0 ? "Yes" : "No",
    inset: title && visibleTitle ? px(title.getBoundingClientRect().left - rect.left) : "—",
    footer: !footer ? "None" : parseFloat(getComputedStyle(footer).borderTopWidth) > 0 ? "Top border" : "No border",
    surface: named(cs.backgroundColor, tokens),
    motion: anim ? `${ms(cs.animationDuration)} ${easing(cs.animationTimingFunction)}` : `${ms(cs.transitionDuration.split(",")[0])} ${easing(cs.transitionTimingFunction.split(",")[0])}`,
  };
}

const wait = (t: number) => new Promise((r) => window.setTimeout(r, t));

export function OverlaysAudit() {
  const fix = useDataState("fix", "current") as Fix;
  const [openId, setOpenId] = useState<string | null>(null);
  const [readings, setReadings] = useState<Partial<Record<Fix, Record<string, Reading | null>>>>({});
  const [running, setRunning] = useState(false);
  const [coarse, setCoarse] = useState(false);

  const measureAll = useCallback(async () => {
    setRunning(true);
    setCoarse(window.matchMedia("(pointer: coarse)").matches);
    const tokens = tokenMap();
    const out: Record<string, Reading | null> = {};
    for (const sp of OVERLAY_SPECIMENS) {
      setOpenId(sp.id);
      // Sheets enter in 500ms; wait past it so readings aren't mid-animation.
      await wait(800);
      out[sp.id] = measureOpen(tokens);
      setOpenId(null);
      await wait(450);
    }
    setReadings((prev) => ({ ...prev, [fix]: out }));
    setRunning(false);
  }, [fix]);

  const current = readings[fix];

  return (
    <>
      <TopbarConfigController config={{ breadcrumbs: [{ label: "Prototype" }, { label: "Slideouts audit" }], actions: [] }} />
      <div className="page-container space-y-8 py-8 pb-32">
        <section className="space-y-3" aria-labelledby="overlay-rules">
          <h2 id="overlay-rules" className="type-label text-muted-foreground">
            Proposed rules by role
          </h2>
          <div className="overflow-x-auto rounded-md border border-border bg-card">
            <table className="w-full min-w-max border-collapse text-left type-caption">
              <thead>
                <tr className="border-b border-border">
                  {["Role", "Phone", "Desktop", "Title", "Close", "Footer"].map((h) => (
                    <th key={h} className="px-3 py-2 type-overline">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-foreground">
                <tr className="border-b border-border">
                  <td className="px-3 py-1.5">Task panel</td>
                  <td className="px-3 py-1.5">Drawer from bottom, 5/6 height, drag handle</td>
                  <td className="px-3 py-1.5">Sheet from right, 448px</td>
                  <td className="px-3 py-1.5">type-title on phone, type-h2 on desktop, foreground</td>
                  <td className="px-3 py-1.5">Ghost ✕ on the title row; separator under the header</td>
                  <td className="px-3 py-1.5">Only for a real action; top border</td>
                </tr>
                <tr className="border-b border-border">
                  <td className="px-3 py-1.5">Menu</td>
                  <td className="px-3 py-1.5">Drawer from bottom, fits content</td>
                  <td className="px-3 py-1.5">DropdownMenu</td>
                  <td className="px-3 py-1.5">type-label, muted: names what the actions apply to</td>
                  <td className="px-3 py-1.5">None: swipe, tap outside, or pick</td>
                  <td className="px-3 py-1.5">None</td>
                </tr>
                <tr>
                  <td className="px-3 py-1.5">Navigation</td>
                  <td className="px-3 py-1.5" colSpan={5}>
                    Sidebar primitive, unchanged
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="type-caption text-muted-foreground">
            Padding everywhere uses the existing --spacing-sheet token (16px). One wrapper, TaskPanel, picks the form, so callers
            can&apos;t drift.
          </p>
        </section>

        <section className="space-y-3" aria-labelledby="overlay-readout">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="overlay-readout" className="type-label text-muted-foreground">
              What the browser paints · {fix === "current" ? "Current" : "Proposed"}
            </h2>
            <Button variant="outline" onClick={measureAll} disabled={running}>
              <Play aria-hidden />
              {running ? "Measuring…" : "Open and measure all"}
            </Button>
          </div>
          <p className="type-caption text-muted-foreground">
            Each slideout opens for a moment, then closes. Flagged values differ from the proposed spec for that role and form.
          </p>
          <div className="overflow-x-auto rounded-md border border-border bg-card">
            <table className="w-full min-w-max border-collapse text-left type-caption">
              <thead>
                <tr className="border-b border-border">
                  <th className="px-3 py-2 type-overline">Slideout</th>
                  <th className="px-3 py-2 type-overline">Form</th>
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
                    <td colSpan={COLUMNS.length + 2} className="px-3 py-1.5 type-overline">
                      {ROLE_NAMES[role]}
                    </td>
                  </tr>,
                  ...OVERLAY_SPECIMENS.filter((sp) => sp.role === role).map((sp) => {
                    const r = current?.[sp.id];
                    const expected = spec(sp.role, sp.form, coarse);
                    return (
                      <tr key={sp.id} className="border-b border-border last:border-0">
                        <td className="px-3 py-1.5 text-foreground">{sp.name}</td>
                        <td className="px-3 py-1.5 text-muted-foreground">{sp.form}</td>
                        {COLUMNS.map((c) => {
                          const value = r ? r[c.key] : current ? "Didn't open" : "—";
                          const want = expected[c.key];
                          const off = r && want != null && value !== want;
                          return (
                            <td
                              key={c.key}
                              data-off={off ? "true" : undefined}
                              title={off ? `Proposed: ${want}` : undefined}
                              className="px-3 py-1.5 tabular-nums text-foreground data-[off=true]:bg-destructive/10 data-[off=true]:font-semibold data-[off=true]:text-destructive"
                            >
                              {value}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  }),
                ])}
              </tbody>
            </table>
          </div>
          {!current ? (
            <p className="type-caption text-muted-foreground">Not measured yet for this state. Press Open and measure all.</p>
          ) : null}
        </section>

        <section className="space-y-4" aria-labelledby="overlay-specimens">
          <h2 id="overlay-specimens" className="type-label text-muted-foreground">
            Open one at a time
          </h2>
          <ul className="flex flex-col gap-item">
            {OVERLAY_SPECIMENS.map((sp) => (
              <li key={sp.id} className="flex min-h-14 items-center justify-between gap-item rounded-md border border-border bg-card p-nest">
                <span className="flex min-w-0 flex-col">
                  <span className="truncate type-title text-foreground">
                    {sp.name} <span className="text-muted-foreground">· {sp.form}</span>
                  </span>
                  <span className="truncate type-caption text-muted-foreground">{sp.source}</span>
                </span>
                <Button variant="outline" onClick={() => setOpenId(sp.id)} disabled={running}>
                  Open
                </Button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {OVERLAY_SPECIMENS.map((sp) => (
        <div key={`${sp.id}:${fix}`}>
          {sp.render({ open: openId === sp.id, onOpenChange: (o) => setOpenId(o ? sp.id : null), fix })}
        </div>
      ))}
      <DataToggle states={FIX_STATES} param="fix" label="Slideout styles" />
    </>
  );
}
