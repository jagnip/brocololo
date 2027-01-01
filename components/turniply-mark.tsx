import { cn } from "@/lib/utils";

const LEAF = { fill: "var(--category-produce-foreground)" };
const FACE = { fill: "var(--foreground)" };
const BLUSH = { fill: "var(--rose-300)" };

/**
 * Turniply's logo mark: a turnip with a rose top, face and blush. Decorative, so always pair it
 * with the wordmark or an accessible name on the parent. Each leaf swings on its own every 12s
 * and when the pointer hovers the mark or its parent link (see `.turniply-mark-leaf-*` in app/turniply-mark.css).
 * The viewBox is cropped to the drawing so lockup gaps are true gaps: size it by height (`h-*`).
 * `app/icon.svg` is the static copy used as the favicon; keep the two drawings in sync.
 */
export function TurniplyMark({ className }: { className?: string }) {
  return (
    <svg viewBox="4.3 1.8 23.4 29.8" className={cn("turniply-mark w-auto shrink-0 overflow-visible", className)} aria-hidden="true">
      <g className="turniply-mark-leaves" style={LEAF}>
        <path className="turniply-mark-leaf-l" d="M16 10c-1.2-3.6-4.2-5.8-8-5.6.2 3.9 3.6 6.2 8 5.6Z" />
        <path className="turniply-mark-leaf-r" d="M16 10c.6-4.2 3.4-7.2 7.6-7.6.1 4.5-3 7.6-7.6 7.6Z" />
      </g>
      <path
        d="M16 9.5c6.6 0 10.5 4 10.5 8.7 0 4.6-4.1 7.6-8.6 8.4-.2 1.6.1 3 .9 4.4-2-.9-3.2-2.5-3.6-4.4C10.7 26 5.5 23 5.5 18.2 5.5 13.5 9.4 9.5 16 9.5Z"
        style={{ fill: "var(--rose-100)", stroke: "var(--rose-300)", strokeWidth: 1.2 }}
      />
      <path
        d="M6.1 15.6C7.2 12 10.8 9.5 16 9.5s8.8 2.5 9.9 6.1c-5.6 1.5-14.2 1.5-19.8 0Z"
        style={{ fill: "var(--primary)" }}
      />
      <circle cx="12.4" cy="19.6" r="1.15" style={FACE} />
      <circle cx="19.6" cy="19.6" r="1.15" style={FACE} />
      <ellipse cx="10.2" cy="21.9" rx="1.5" ry="0.9" style={BLUSH} />
      <ellipse cx="21.8" cy="21.9" rx="1.5" ry="0.9" style={BLUSH} />
      <path
        d="M14.6 21.5c.8.8 2 .8 2.8 0"
        fill="none"
        style={{ stroke: "var(--foreground)", strokeWidth: 1, strokeLinecap: "round" }}
      />
    </svg>
  );
}
