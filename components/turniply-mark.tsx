import { cn } from "@/lib/utils";

/** Colours from the ingredient icon set (public/icons/ingredients), as the `--icon-*` tokens in DESIGN.md. */
const ICON = {
  leaf: "var(--icon-leaf)",
  ink: "var(--icon-ink)",
  pale: "var(--icon-pale)",
  blush: "var(--icon-blush)",
  highlight: "var(--icon-highlight)",
};
/** The cap is the design system's rose. */
const CAP = "var(--primary)";

/**
 * Turniply's logo mark: the ingredient-icon turnip with a rose cap and a face, drawn in the icon set's
 * style (flat fills, tapered #4a2d2d brush strokes, no outline). Decorative, so always pair it with the
 * wordmark or an accessible name on the parent. Each leaf swings on its own every 12s and when the
 * pointer hovers the mark or its parent link (see `.turniply-mark-leaf-*` in app/turniply-mark.css).
 * The viewBox is cropped to the drawing so lockup gaps are true gaps: size it by height (`h-*`).
 * Source: derived from public/icons/ingredients/turnip.svg. `app/icon.svg` and `app/apple-icon.png`
 * are static copies on the canvas tile; keep them in sync.
 */
export function TurniplyMark({ className }: { className?: string }) {
  return (
    <svg viewBox="19.5 14 63.5 82" className={cn("turniply-mark w-auto shrink-0 overflow-visible", className)} aria-hidden="true">
      <g className="turniply-mark-leaf-r">
        <path fill={ICON.leaf} d="M52.2,34.3s5.2,-11.6,7.6,-12.8c2.4,-1.2,2.7,1.8,2.7,1.8,0,0,4.2,-5.7,8.7,-7.2,4.5,-1.5,5.6,0,5,2.6s-3.2,5.5,-3.2,5.5c0,0,4.6,0.4,4.7,4.1,0.1,3.7,-5.3,4.9,-9.7,5.1s-7.8,-0.1,-11.3,0.2c-2.4,0.3,-4.5,0.8,-4.5,0.8Z" />
        <path fill={ICON.ink} d="M52.5,36.4Q60.8,30.4 71.1,23.2Q59,27.9 52.5,36.4Z" />
        <path fill={ICON.ink} d="M62.7,28.5Q67.4,28.5 72.4,28.1Q67.3,26.9 62.7,28.5Z" />
        <path fill={ICON.ink} d="M59.2,30.9Q59.8,28.1 60,25.1Q58.3,27.9 59.2,30.9Z" />
      </g>
      <g className="turniply-mark-leaf-l">
        <path fill={ICON.leaf} d="M51.7,38.1s-2.3,-9.4,-5.3,-14,-4.7,-3,-5.1,-2.1c-0.4,0.8,-0.3,1.7,-0.3,1.7,0,0,-6.7,-8,-11.5,-6.2,-4.1,1.5,-0.7,7.3,2.7,9s5.4,1.9,5.4,1.9c0,0,-6.8,1,-5.2,4.8,1.3,3.2,9.8,2,13.8,3.8,4,1.8,5.4,2.4,5.4,2.4l0.1,-1.1Z" />
        <path fill={ICON.ink} d="M51.4,38.5Q46.7,25.8 34.8,20.9Q44.5,27.9 51.4,38.5Z" />
        <path fill={ICON.ink} d="M44.5,30.6Q40.4,28.7 36.2,30Q40.3,30.3 44.5,30.6Z" />
        <path fill={ICON.ink} d="M46.5,29.2Q46.5,26.7 45,25Q45.2,27.2 46.5,29.2Z" />
      </g>
      <path fill={ICON.ink} d="M51.6,43Q54,40.1 51.9,37Q50.4,39.9 51.6,43Z" />
      <path fill={ICON.pale} d="M81.79,64.69c-.56,2.55-1.77,5.33-3.7,8.33-6.95,10.76-19.49,13.39-21.36,13.65-1.87.26-1.78,2.2-1.95,3.56-.17,1.36-1.1,4.24-2.8,4.24s-1.1-1.1-1.19-3.05c-.08-1.95-.26-5-2.63-5.68-2.37-.68-18.82-1.860-24.5-9.49-2.13-2.86-2.890-6.35-2.54-10.02.58-6.1,4.23-12.66,9.74-17.53,8.81-7.8,28.73-9.49,44.07.68,5.47,3.63,8.3,8.72,6.840,15.32Z" />
      <path fill={CAP} d="M24.2,57C25.8,54 28.1,51.1 30.9,48.7C39.7,40.9 59.6,39.2 74.9,49.4C77.7,51.2 79.8,53.4 81,55.9C74.2,60.2 62.5,63.4 52.4,63.1C41.6,62.8 30.6,60.6 24.2,57Z" />
      <path fill={ICON.ink} d="M31.5,53.2Q37.3,56.6 44.5,55.8Q37.7,54.2 31.5,53.2Z" />
      <path fill={ICON.ink} d="M56,55.6Q57.5,56.5 59,55.6Q57.5,54.7 56,55.6Z" />
      <path fill={ICON.ink} d="M64.5,53.6Q69.3,54.5 73,51.6Q68.7,52.3 64.5,53.6Z" />
      <path fill={ICON.ink} d="M80.2,68.5Q73.8,80.1 58.5,85.6Q75.2,81.9 80.2,68.5Z" />
      <path fill={ICON.ink} d="M54.2,88.5Q53,91.3 52.6,93.6Q54.6,91.7 54.2,88.5Z" />
      <path fill={ICON.blush} d="M33.2,76.4c0-1.5,1.8-2.5,3.9-2.5s3.6,1,3.6,2.4-1.7,2.5-3.8,2.5-3.7-.9-3.7-2.4ZM63.9,76.3c0-1.4,1.6-2.4,3.7-2.4s3.8,1,3.8,2.5-1.7,2.4-3.7,2.4-3.8-1-3.8-2.5Z" />
      <path fill={ICON.ink} d="M40,71.4a3,3 0 1,0 6,0a3,3 0 1,0 -6,0Z" />
      <path fill={ICON.ink} d="M58.6,71.4a3,3 0 1,0 6,0a3,3 0 1,0 -6,0Z" />
      <path fill={ICON.ink} d="M48.6,76.6Q52.3,82.7 56,76.6Q52.3,78.5 48.6,76.6Z" />
      <path fill={ICON.highlight} d="M43,70.2a0.9,0.9 0 1,0 1.9,0a0.9,0.9 0 1,0 -1.9,0Z" />
      <path fill={ICON.highlight} d="M61.6,70.2a0.9,0.9 0 1,0 1.9,0a0.9,0.9 0 1,0 -1.9,0Z" />
    </svg>
  );
}
