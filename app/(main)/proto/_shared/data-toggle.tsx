"use client";

// PROTOTYPE — dev-only data toggle (emil-break-ui). Sits above the variant picker. Delete with /proto.
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export const DATA_STATES = [
  { value: "demo", label: "Demo" },
  { value: "worst", label: "Worst case" },
  { value: "no-layouts", label: "No layouts" },
  { value: "one", label: "One" },
  { value: "many", label: "120 items · 40 layouts" },
] as const;

export function useDataState(param = "data", fallback = "demo") {
  return useSearchParams().get(param) ?? fallback;
}

export const SAVED_LIST_DATA_STATES = [
  { value: "demo", label: "Demo" },
  { value: "worst", label: "Worst case" },
  { value: "empty", label: "No lists" },
  { value: "one", label: "One" },
  { value: "many", label: "25 lists" },
] as const;

export function DataToggle({
  states = DATA_STATES,
  param = "data",
  label = "Data",
  bottom = 68,
}: {
  states?: ReadonlyArray<{ value: string; label: string }>;
  param?: string;
  label?: string;
  /** Stack a second toggle above the first. */
  bottom?: number;
}) {
  const current = useDataState(param, states[0]?.value ?? "demo");
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  return (
    <div
      role="radiogroup"
      aria-label={label}
      style={{
        position: "fixed",
        bottom,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 2147483646,
        display: "flex",
        gap: 2,
        padding: 3,
        borderRadius: 8,
        background: "#e5e5e5",
        font: "12px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        maxWidth: "calc(100vw - 16px)",
        overflowX: "auto",
      }}
    >
      {states.map((s) => (
        <button
          key={s.value}
          type="button"
          role="radio"
          aria-checked={current === s.value}
          onClick={() => {
            const next = new URLSearchParams(params.toString());
            next.set(param, s.value);
            router.replace(`${pathname}?${next.toString()}`, { scroll: false });
          }}
          style={{
            border: 0,
            borderRadius: 6,
            padding: "6px 10px",
            whiteSpace: "nowrap",
            cursor: "pointer",
            background: current === s.value ? "#fff" : "transparent",
            color: "#171717",
            boxShadow: current === s.value ? "0 1px 2px rgba(0,0,0,0.12)" : "none",
          }}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}
