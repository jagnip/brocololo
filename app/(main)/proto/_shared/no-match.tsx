// PROTOTYPE — documented empty-state composition (docs/design-system-patterns.md), no-match wording.
import { SearchX } from "lucide-react";

export function NoMatch({ noun }: { noun: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-comfort rounded-xl border border-dashed border-border bg-card px-empty-x py-empty-y text-center"
    >
      <div className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground" aria-hidden="true">
        <SearchX className="size-6" />
      </div>
      <div className="space-y-cozy">
        <p className="type-title text-foreground">No {noun} match these filters</p>
        <p className="max-w-sm type-body-relaxed text-muted-foreground">Try changing or clearing your filters.</p>
      </div>
    </div>
  );
}
