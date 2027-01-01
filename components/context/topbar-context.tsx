"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { BreadcrumbsItem } from "@/components/ui/breadcrumbs";

export type TopbarBadgeConfig = {
  label: string;
  variant?: "default" | "secondary" | "destructive" | "outline";
};

export type TopbarActionConfig = {
  id: string;
  label: string;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  ariaBusy?: boolean;
  variant?: "default" | "outline" | "secondary" | "ghost";
  size?: "default" | "sm" | "lg" | "icon";
  ariaLabel?: string;
  icon?: ReactNode;
};

export type TopbarOverflowMenuItem = {
  id: string;
  label: string;
  href?: string;
  onSelect?: () => void;
  disabled?: boolean;
  destructive?: boolean;
  /** Required: every menu action shows a leading icon (Plus add/create, Pencil edit/rename, Trash2 delete). */
  icon: ReactNode;
};

export type TopbarOverflowMenuConfig = {
  ariaLabel: string;
  items: TopbarOverflowMenuItem[];
};

export type TopbarConfig = {
  actions: TopbarActionConfig[];
  overflowMenu?: TopbarOverflowMenuConfig;
  /** When set, shown in the app header next to the sidebar trigger (see AppTopbar). */
  breadcrumbs?: BreadcrumbsItem[];
  /** When set, shown immediately after the breadcrumb trail in the app header. */
  leftContent?: ReactNode;
  /**
   * Views of this page (e.g. `ViewTabs`): a sub-bar row under the header's main row, so the
   * switch reads as part of the page rather than a peer of its title.
   */
  subNav?: ReactNode;
  badge?: TopbarBadgeConfig;
  rightContent?: ReactNode;
  /**
   * Mobile back button target. Omit to use the nearest linked breadcrumb ancestor;
   * `null` marks a tab root (no back button, large title).
   */
  back?: { label: string; href: string } | null;
  /** Mobile header title when it should differ from the breadcrumb leaf. */
  title?: string;
  /**
   * The page saves in the background (no Save button). Reserves the header's save-status slot,
   * so the spinner and "Saved" check appear without moving anything.
   */
  autosave?: boolean;
};

type TopbarContextValue = {
  config: TopbarConfig | null;
  setConfig: (config: TopbarConfig) => void;
  clearConfig: () => void;
  isLogFilterPending: boolean;
  setLogFilterPending: (source: string, pending: boolean) => void;
  /** A background save is in flight somewhere on the page (shown in the header). */
  isSaving: boolean;
  setSaving: (source: string, saving: boolean) => void;
};

/**
 * The page's primary text action (filled, no icon), e.g. Save plan. On mobile it moves out of the
 * header into `MobilePrimaryActionBar` above the tab bar; secondary actions stay in the header.
 */
export function getMobilePrimaryAction(actions: TopbarActionConfig[] | undefined) {
  if (!actions) return null;
  for (let i = actions.length - 1; i >= 0; i -= 1) {
    const action = actions[i];
    if (!action.icon && (action.variant ?? "default") === "default") return action;
  }
  return null;
}

/** Adds or removes one source from a set of in-flight sources, keeping the same object when nothing changes. */
function toggleSource(prev: Record<string, boolean>, source: string, on: boolean) {
  if (on) return prev[source] ? prev : { ...prev, [source]: true };
  if (!(source in prev)) return prev;
  const next = { ...prev };
  delete next[source];
  return next;
}

/** Bridges a page's cleanup → re-register gap; short so a route change shows its skeleton at once. */
const TOPBAR_CLEAR_DELAY_MS = 100;

const TopbarContext = createContext<TopbarContextValue | null>(null);

export function TopbarProvider({ children }: { children: ReactNode }) {
  const [config, setConfigState] = useState<TopbarConfig | null>(null);
  const clearTimeoutRef = useRef<number | null>(null);
  const [logPendingSources, setLogPendingSources] = useState<
    Record<string, boolean>
  >({});
  const [savingSources, setSavingSources] = useState<Record<string, boolean>>({});

  const setConfig = useCallback((next: TopbarConfig) => {
    // If a clear was scheduled by an outgoing route, cancel it so topbar stays stable.
    if (clearTimeoutRef.current != null) {
      window.clearTimeout(clearTimeoutRef.current);
      clearTimeoutRef.current = null;
    }
    setConfigState(next);
  }, []);

  const clearConfig = useCallback(() => {
    // Hold the previous config only long enough to bridge the unmount → mount of one commit
    // (pages re-register on every config change). Holding it longer shows the *previous* tab's
    // header on the new route, then swaps to a skeleton once the hold expires.
    if (clearTimeoutRef.current != null) {
      window.clearTimeout(clearTimeoutRef.current);
    }
    clearTimeoutRef.current = window.setTimeout(() => {
      setConfigState(null);
      clearTimeoutRef.current = null;
    }, TOPBAR_CLEAR_DELAY_MS);
  }, []);

  const setLogFilterPending = useCallback((source: string, pending: boolean) => {
    setLogPendingSources((prev) => toggleSource(prev, source, pending));
  }, []);

  const setSaving = useCallback((source: string, saving: boolean) => {
    setSavingSources((prev) => toggleSource(prev, source, saving));
  }, []);

  const value = useMemo(
    () => ({
      config,
      setConfig,
      clearConfig,
      isLogFilterPending: Object.keys(logPendingSources).length > 0,
      setLogFilterPending,
      isSaving: Object.keys(savingSources).length > 0,
      setSaving,
    }),
    [config, setConfig, clearConfig, logPendingSources, setLogFilterPending, savingSources, setSaving],
  );

  return <TopbarContext.Provider value={value}>{children}</TopbarContext.Provider>;
}

/**
 * Reports a background save to the header's save status (`TopbarSaveStatus`). Safe outside the
 * app shell (e.g. the public shared grocery list), where it does nothing.
 */
export function useReportSaving(source: string, saving: boolean) {
  const setSaving = useContext(TopbarContext)?.setSaving;
  useEffect(() => {
    if (!setSaving) return;
    setSaving(source, saving);
    return () => setSaving(source, false);
  }, [saving, setSaving, source]);
}

export function useTopbar() {
  const context = useContext(TopbarContext);
  if (!context) {
    throw new Error("useTopbar must be used within TopbarProvider");
  }
  return context;
}
