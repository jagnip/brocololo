"use client";

import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { useTopbar } from "@/components/context/topbar-context";
import { cn } from "@/lib/utils";

/** How long the check stays after a background save finishes. */
const SAVED_VISIBLE_MS = 1500;

/**
 * Header save status for pages that save in the background (`TopbarConfig.autosave`).
 * The 20px icon slot is always reserved, so the spinner and check never move the header.
 * Mobile shows the icon only; desktop adds "Saving…" / "Saved". Explicit Save buttons keep
 * their own "Saving…" label, and loading lists keep their pulse.
 */
export function TopbarSaveStatus() {
  const { isSaving } = useTopbar();
  const [prevSaving, setPrevSaving] = useState(isSaving);
  const [showSaved, setShowSaved] = useState(false);

  // Saving → done: show the check (state adjusted during render, not in an effect).
  if (prevSaving !== isSaving) {
    setPrevSaving(isSaving);
    setShowSaved(!isSaving);
  }

  useEffect(() => {
    if (!showSaved) return;
    const timer = window.setTimeout(() => setShowSaved(false), SAVED_VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [showSaved]);

  const phase = isSaving ? "saving" : showSaved ? "saved" : "idle";

  return (
    <div
      role="status"
      aria-live="polite"
      data-phase={phase}
      className="flex h-11 items-center gap-2 px-1 type-caption text-muted-foreground md:h-9"
    >
      <span className="flex size-5 items-center justify-center" aria-hidden="true">
        {phase === "saving" ? <Loader2 className="size-4 animate-spin" /> : null}
        {phase === "saved" ? <Check className="size-4" /> : null}
      </span>
      <span className={cn("max-md:sr-only", phase === "idle" && "sr-only")}>
        {phase === "saving" ? "Saving…" : phase === "saved" ? "Saved" : ""}
      </span>
    </div>
  );
}
