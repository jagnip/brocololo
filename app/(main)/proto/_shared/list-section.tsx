// PROTOTYPE — Catalog's list rhythm, shared by every grocery prototype. Delete with /proto.
// Page: page-container → filter bar (pt-1 pb-4) → sections gap-6 → heading + rows gap-item → rows gap-item.
import { cn } from "@/lib/utils";

export const LIST_SECTIONS = "flex flex-col gap-6";
export const LIST_SECTION = "flex flex-col gap-item";
export const LIST_ROWS = "flex flex-col gap-item";

export function SectionHeading({
  id,
  name,
  count,
  as: Tag = "h2",
  className,
}: {
  id?: string;
  name: string;
  count?: number;
  as?: "h2" | "h3";
  className?: string;
}) {
  return (
    <Tag
      id={id}
      className={cn(
        "flex items-baseline gap-2 type-label text-muted-foreground",
        className,
      )}
    >
      {name}
      {count != null ? (
        <span className="type-caption tabular-nums text-muted-foreground">
          {count}
        </span>
      ) : null}
    </Tag>
  );
}
