"use client";

import { useEffect, useState } from "react";

export function useLogVisualViewport() {
  const [box, setBox] = useState<{ height: number; bottomInset: number } | null>(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const sync = () => setBox({ height: viewport.height, bottomInset: Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) });
    sync();
    viewport.addEventListener("resize", sync);
    viewport.addEventListener("scroll", sync);
    return () => { viewport.removeEventListener("resize", sync); viewport.removeEventListener("scroll", sync); };
  }, []);
  return box;
}

export function preventAutoFocusOnTouch(event: Event) {
  if (window.matchMedia("(pointer: coarse)").matches) event.preventDefault();
}
