"use client";

// PROTOTYPE: keyboard-aware sizing for sheets and dialogs on phones.

import { useEffect, useState } from "react";

export type VisualViewportBox = {
  /** Visible height above the software keyboard, in px. */
  height: number;
  /** How far the keyboard (or browser chrome) covers the bottom of the layout viewport, in px. */
  bottomInset: number;
};

/**
 * Tracks `window.visualViewport`. Both iOS Safari and Android Chrome (default `resizes-visual`)
 * shrink only the visual viewport when the keyboard opens, so fixed bottom UI must be lifted by hand.
 */
export function useVisualViewport(): VisualViewportBox | null {
  const [box, setBox] = useState<VisualViewportBox | null>(null);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const sync = () => {
      setBox({
        height: viewport.height,
        bottomInset: Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop),
      });
    };
    sync();
    viewport.addEventListener("resize", sync);
    viewport.addEventListener("scroll", sync);
    return () => {
      viewport.removeEventListener("resize", sync);
      viewport.removeEventListener("scroll", sync);
    };
  }, []);

  return box;
}

/** Radix focuses the first field on open; on touch that pops the keyboard before the user asked. */
export function preventAutoFocusOnTouch(event: Event) {
  if (window.matchMedia("(pointer: coarse)").matches) event.preventDefault();
}
