"use client";

// PROTOTYPE — three candidate EmptyState treatments for /proto/empty-states. Delete with the route.
// Every direction renders the same normalized content; they differ only in surface, alignment and scale.
import type { ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type Direction = "dashed" | "open" | "row";
export type Size = "page" | "section" | "inline";

export type EmptyContent = {
  icon: ReactNode;
  title: string;
  description: string;
  action?: { label: string; variant?: "default" | "outline" };
};

function Action({ action, size }: { action: NonNullable<EmptyContent["action"]>; size: Size }) {
  return (
    <Button
      type="button"
      variant={action.variant ?? "default"}
      size={size === "inline" ? "sm" : "default"}
      onClick={() => toast(`Prototype: ${action.label}`)}
    >
      {action.label}
    </Button>
  );
}

function IconCircle({ icon, size }: { icon: ReactNode; size: "lg" | "md" }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground",
        size === "lg" ? "size-14 [&_svg]:size-6" : "size-10 [&_svg]:size-5",
      )}
    >
      {icon}
    </div>
  );
}

/** Dashed: the documented composition, scaled down for sections and flattened to a row inline. */
function Dashed({ content, size }: { content: EmptyContent; size: Size }) {
  if (size === "inline") {
    return (
      <div role="status" className="flex flex-wrap items-center gap-comfort rounded-md border border-dashed border-border bg-card p-nest">
        <span aria-hidden="true" className="text-muted-foreground [&_svg]:size-4">{content.icon}</span>
        <div className="min-w-0 flex-1">
          <p className="type-body text-foreground">{content.title}</p>
          <p className="type-caption text-muted-foreground">{content.description}</p>
        </div>
        {content.action ? <Action action={content.action} size={size} /> : null}
      </div>
    );
  }
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col items-center justify-center gap-comfort border border-dashed border-border bg-card px-empty-x text-center",
        size === "page" ? "rounded-xl py-empty-y" : "rounded-lg py-8",
      )}
    >
      <IconCircle icon={content.icon} size={size === "page" ? "lg" : "md"} />
      <div className="space-y-cozy">
        <p className="type-title text-foreground">{content.title}</p>
        <p className="max-w-sm type-body-relaxed text-muted-foreground">{content.description}</p>
      </div>
      {content.action ? <Action action={content.action} size={size} /> : null}
    </div>
  );
}

/** Open canvas: no container. Only page-level states get an icon; smaller ones are text-first. */
function Open({ content, size }: { content: EmptyContent; size: Size }) {
  if (size === "page") {
    return (
      <div role="status" className="flex flex-col items-center justify-center gap-comfort px-empty-x py-empty-y text-center">
        <IconCircle icon={content.icon} size="lg" />
        <div className="space-y-cozy">
          <p className="type-title text-foreground">{content.title}</p>
          <p className="max-w-sm type-body-relaxed text-muted-foreground">{content.description}</p>
        </div>
        {content.action ? <Action action={content.action} size={size} /> : null}
      </div>
    );
  }
  if (size === "section") {
    return (
      <div role="status" className="flex flex-col items-start gap-item py-comfort">
        <div className="space-y-tight">
          <p className="type-title text-foreground">{content.title}</p>
          <p className="max-w-prose type-body text-muted-foreground">{content.description}</p>
        </div>
        {content.action ? <Action action={{ ...content.action, variant: "outline" }} size="inline" /> : null}
      </div>
    );
  }
  return (
    <div role="status" className="flex flex-wrap items-center gap-x-comfort gap-y-item">
      <p className="type-body text-muted-foreground">
        <span className="text-foreground">{content.title}.</span> {content.description}
      </p>
      {content.action ? <Action action={{ ...content.action, variant: "outline" }} size="inline" /> : null}
    </div>
  );
}

/** Row: a solid, left-aligned card that speaks the same language as list rows. */
function Row({ content, size }: { content: EmptyContent; size: Size }) {
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col gap-comfort rounded-md border border-border bg-card sm:flex-row sm:items-center",
        size === "page" ? "rounded-lg p-6" : "min-h-14 p-nest",
      )}
    >
      {size === "inline" ? (
        <span aria-hidden="true" className="text-muted-foreground [&_svg]:size-4">{content.icon}</span>
      ) : (
        <div
          aria-hidden="true"
          className={cn(
            "flex shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground",
            size === "page" ? "size-12 [&_svg]:size-6" : "size-9 [&_svg]:size-4",
          )}
        >
          {content.icon}
        </div>
      )}
      <div className="min-w-0 flex-1 space-y-tight">
        <p className={size === "inline" ? "type-body text-foreground" : "type-title text-foreground"}>{content.title}</p>
        <p className={cn("text-muted-foreground", size === "inline" ? "type-caption" : "type-body")}>{content.description}</p>
      </div>
      {content.action ? <Action action={content.action} size={size} /> : null}
    </div>
  );
}

export function ProposedEmptyState({ direction, content, size }: { direction: Direction; content: EmptyContent; size: Size }) {
  if (direction === "dashed") return <Dashed content={content} size={size} />;
  if (direction === "open") return <Open content={content} size={size} />;
  return <Row content={content} size={size} />;
}
