import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type EmptyStateSize = "page" | "section" | "inline";

type EmptyStateProps = {
  size: EmptyStateSize;
  /** Grey Lucide icon; never an ingredient illustration. */
  icon: LucideIcon;
  title: string;
  /** One sentence. */
  description: string;
  /** At most one Button, or Button asChild wrapping a Link. */
  action?: ReactNode;
  /** Spans every column of a grid parent. */
  grid?: boolean;
};

export function EmptyState({
  size,
  icon: Icon,
  title,
  description,
  action,
  grid = false,
}: EmptyStateProps) {
  const common = {
    role: "status" as const,
    "data-size": size,
    ...(grid ? { "data-grid": "true" } : {}),
  };
  const span = grid ? "col-span-full" : undefined;

  if (size === "inline") {
    return (
      <div
        {...common}
        className={cn(
          "flex flex-wrap items-center gap-comfort rounded-md border border-dashed border-border bg-card p-nest",
          span,
        )}
      >
        <span aria-hidden="true" className="text-muted-foreground">
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="type-body text-foreground">{title}</p>
          <p className="type-caption text-muted-foreground">{description}</p>
        </div>
        {action}
      </div>
    );
  }

  const page = size === "page";
  return (
    <div
      {...common}
      className={cn(
        "flex flex-col items-center justify-center gap-comfort border border-dashed border-border bg-card px-empty-x text-center",
        page ? "rounded-xl py-empty-y" : "rounded-lg py-empty-section-y",
        span,
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground",
          page ? "size-14" : "size-10",
        )}
      >
        <Icon className={page ? "size-6" : "size-5"} />
      </div>
      <div className="space-y-cozy">
        <p className="type-title text-foreground">{title}</p>
        <p className="mx-auto max-w-sm type-body-relaxed text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}
