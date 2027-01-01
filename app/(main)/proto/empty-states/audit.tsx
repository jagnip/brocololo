"use client";

// PROTOTYPE — /proto/empty-states audit + picker. Renders every live empty state in a stand-in for its
// real surroundings, either as shipped (Current) or through one candidate treatment. Delete with the route.
import { useId, useState } from "react";
import type { ReactNode } from "react";
import { TopbarConfigController } from "@/components/topbar-config";
import type { TopbarConfig } from "@/components/context/topbar-context";
import { IconSearchInput } from "@/components/icon-search-input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { ProposedEmptyState, type Direction, type Size } from "./directions";
import { ProtoHarness } from "./picker";
import {
  ABSENT_VALUES,
  COMBOBOX_LABELS,
  DEAD,
  PLACEHOLDERS,
  SPECIMENS,
  TREATMENTS,
  type Context,
  type Kind,
  type Specimen,
} from "./specimens";

type View = "current" | Direction;

const TOPBAR: TopbarConfig = {
  breadcrumbs: [{ label: "Prototype" }, { label: "Empty states" }],
  actions: [],
};

const KIND_LABEL: Record<Kind, string> = {
  "first-use": "First use",
  "no-match": "No matches",
  completion: "Completion",
  blocked: "Blocked",
};

const SIZE_GROUPS: { size: Size; title: string; caption: string }[] = [
  { size: "page", title: "Page", caption: "The empty state is the page's whole content, under its filters at most." },
  { size: "section", title: "Section", caption: "One region of a page or panel is empty, under its own heading." },
  { size: "inline", title: "Inline", caption: "Inside a dialog, form or editor, next to controls that fill it." },
];

const DIRECTION_NOTES: Record<View, { axis: string; rules: string[] }> = {
  current: {
    axis: "As shipped. Markup copied verbatim from each source line.",
    rules: [],
  },
  dashed: {
    axis: "Surface: the documented dashed block, at three scales.",
    rules: [
      "Page: rounded-xl dashed block, px-empty-x py-empty-y, size-14 icon circle.",
      "Section: the same block at rounded-lg py-8 with a size-10 icon circle.",
      "Inline: a dashed row (rounded-md p-nest) with a 16px icon, title, caption and an optional small action.",
    ],
  },
  open: {
    axis: "Surface: none. Only page states get an icon; smaller states are text-first.",
    rules: [
      "Page: centered stack on the canvas, size-14 icon circle, no border or fill.",
      "Section: left-aligned title and description, with an optional outline small action.",
      "Inline: one muted sentence (\"Title. Description.\") with an optional outline small action.",
    ],
  },
  row: {
    axis: "Alignment: a solid, left-aligned card in the list-row language.",
    rules: [
      "Page: solid rounded-lg card, p-6, size-12 icon tile, action on the right from sm up.",
      "Section: a row the height of a list row (min-h-14, p-nest) with a size-9 icon tile.",
      "Inline: the same row with a bare 16px icon and a caption description.",
    ],
  },
};

const SHARED_RULES = [
  "Anatomy: grey Lucide icon in a muted circle (never an ingredient illustration), type-title title, one-sentence description, at most one action. role=\"status\" on every state.",
  "First use: \"No {things} yet\". The action creates the thing, with the same label as the header action.",
  "No matches: \"No {things} match {these filters | your search}\" with SearchX and an outline Clear action.",
  "Completion: say what finished, then how to review it. Optional outline action.",
  "Blocked: name the missing prerequisite. The action goes to it.",
];

function Frame({ context, children }: { context: Context; children: ReactNode }) {
  if (context.type === "dialog") {
    return (
      <div className="max-w-xl overflow-hidden rounded-lg border border-border bg-card shadow-rose-md">
        <div className="border-b border-border px-6 py-5">
          <p className="type-h2">{context.title}</p>
        </div>
        <div className="space-y-item p-6">
          {context.heading ? <p className="type-label text-muted-foreground">{context.heading}</p> : null}
          {children}
        </div>
      </div>
    );
  }
  if (context.type === "section" || context.type === "column") {
    return (
      <div className={cn("space-y-item rounded-lg border border-border bg-background p-gutter", context.type === "column" && "max-w-sm")}>
        <p className={context.type === "column" ? "type-label text-muted-foreground" : "type-h2"}>{context.heading}</p>
        {children}
      </div>
    );
  }
  return (
    <div className="rounded-lg border border-border bg-background p-gutter">
      {context.type === "filters" ? <FilterBar query={context.query} showBought={context.showBought} /> : null}
      {children}
    </div>
  );
}

function FilterBar({ query, showBought }: { query: string; showBought?: boolean }) {
  const [value, setValue] = useState(query);
  const [bought, setBought] = useState(false);
  const switchId = useId();
  return (
    <div className="flex flex-wrap items-center gap-item pt-1 pb-4">
      <IconSearchInput aria-label="Search" placeholder="Search" value={value} onValueChange={setValue} className="w-full md:w-72" />
      {showBought ? (
        <label htmlFor={switchId} className="flex items-center gap-item type-body md:ml-auto">
          <Switch id={switchId} checked={bought} onCheckedChange={setBought} />
          Show bought
        </label>
      ) : null}
    </div>
  );
}

function SpecimenCard({ specimen, view }: { specimen: Specimen; view: View }) {
  return (
    <article className="space-y-item" aria-labelledby={`specimen-${specimen.id}`}>
      <div className="space-y-tight">
        <div className="flex flex-wrap items-center gap-x-comfort gap-y-tight">
          <h3 id={`specimen-${specimen.id}`} className="type-title">{specimen.name}</h3>
          <Badge variant="outline">{KIND_LABEL[specimen.kind]}</Badge>
        </div>
        <p className="type-caption text-muted-foreground">
          {specimen.route} · <code>{specimen.source}</code>
        </p>
      </div>
      <Frame context={specimen.context}>
        {view === "current" ? (
          specimen.current()
        ) : (
          <ProposedEmptyState direction={view} content={specimen.proposal} size={specimen.size} />
        )}
      </Frame>
      <details open={view === "current"} className="type-caption text-muted-foreground">
        <summary className="cursor-pointer">Current issues ({specimen.issues.length})</summary>
        <ul className="mt-tight space-y-tight">
          {specimen.issues.map((issue) => <li key={issue}>{issue}</li>)}
        </ul>
      </details>
    </article>
  );
}

function SourceTable({ title, caption, rows }: { title: string; caption: string; rows: { source: string; note: string }[] }) {
  return (
    <section className="space-y-item">
      <div className="space-y-tight">
        <h2 className="type-h2">{title}</h2>
        <p className="type-caption text-muted-foreground">{caption}</p>
      </div>
      <table className="w-full border-collapse text-left type-body">
        <tbody>
          {rows.map((row) => (
            <tr key={row.source} className="border-b border-border align-top">
              <td className="py-item pr-comfort"><code className="type-caption">{row.source}</code></td>
              <td className="py-item">{row.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-nest">
      <p className="type-metric">{value}</p>
      <p className="type-caption text-muted-foreground">{label}</p>
    </div>
  );
}

function Audit({ view }: { view: View }) {
  const note = DIRECTION_NOTES[view];
  return (
    <div className="page-container space-y-10 pb-24">
      <TopbarConfigController config={TOPBAR} />

      <section className="space-y-comfort">
        <div className="grid grid-cols-2 gap-item md:grid-cols-4">
          <Stat value={String(SPECIMENS.length)} label="live empty states" />
          <Stat value={String(TREATMENTS.length)} label="distinct treatments" />
          <Stat value="4" label="title styles (h1, h2, title, none)" />
          <Stat value="0" label="validator findings on any of them" />
        </div>
        <div className="space-y-tight rounded-lg border border-border bg-card p-nest">
          <p className="type-label text-muted-foreground">{view === "current" ? "Current" : "Proposal"}</p>
          <p className="type-body">{note.axis}</p>
          {note.rules.length ? (
            <ul className="list-disc space-y-tight pl-5 type-body text-muted-foreground">
              {[...note.rules, ...SHARED_RULES].map((rule) => <li key={rule}>{rule}</li>)}
            </ul>
          ) : null}
        </div>
      </section>

      {SIZE_GROUPS.map((group) => {
        const specimens = SPECIMENS.filter((specimen) => specimen.size === group.size);
        return (
          <section key={group.size} className="space-y-block">
            <div className="space-y-tight">
              <h2 className="type-h2">{group.title} ({specimens.length})</h2>
              <p className="type-caption text-muted-foreground">{group.caption}</p>
            </div>
            <div className={cn("grid gap-x-block gap-y-10", group.size !== "page" && "lg:grid-cols-2")}>
              {specimens.map((specimen) => <SpecimenCard key={specimen.id} specimen={specimen} view={view} />)}
            </div>
          </section>
        );
      })}

      <section className="space-y-item">
        <h2 className="type-h2">Current treatments</h2>
        <table className="w-full border-collapse text-left type-body">
          <thead>
            <tr className="border-b border-border">
              <th className="py-item pr-comfort type-overline text-muted-foreground">Treatment</th>
              <th className="py-item pr-comfort type-overline text-muted-foreground">States</th>
              <th className="py-item type-overline text-muted-foreground">Files</th>
            </tr>
          </thead>
          <tbody>
            {TREATMENTS.map((row) => (
              <tr key={row.name} className="border-b border-border">
                <td className="py-item pr-comfort">{row.name}</td>
                <td className="py-item pr-comfort tabular-nums">{row.count}</td>
                <td className="py-item tabular-nums">{row.files}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <SourceTable title="Dead empty states" caption="Not rendered by any route a user can reach. Delete them, don't migrate them." rows={DEAD} />
      <SourceTable title="Slot placeholders (separate pattern)" caption="Drop targets and empty slots. Already consistent with each other. Out of scope." rows={PLACEHOLDERS} />
      <SourceTable title="Absent values (not empty states)" caption="A missing field on a filled record. Keep as muted type-body text." rows={ABSENT_VALUES} />

      <section className="space-y-item">
        <div className="space-y-tight">
          <h2 className="type-h2">Combobox empty labels</h2>
          <p className="type-caption text-muted-foreground">
            SearchableSelect and Command no-result text. The trailing period is used inconsistently. Proposal: &quot;No {"{things}"} found&quot;, plural, no period.
          </p>
        </div>
        <ul className="flex flex-wrap gap-item">
          {COMBOBOX_LABELS.map((row) => (
            <li key={row.label}><Badge variant="outline">{row.label} <span className="tabular-nums text-muted-foreground">×{row.count}</span></Badge></li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export function EmptyStatesHarness() {
  return (
    <ProtoHarness
      variants={[
        { name: "Current", render: () => <Audit view="current" /> },
        { name: "Dashed", render: () => <Audit view="dashed" /> },
        { name: "Open canvas", render: () => <Audit view="open" /> },
        { name: "Row", render: () => <Audit view="row" /> },
      ]}
    />
  );
}
