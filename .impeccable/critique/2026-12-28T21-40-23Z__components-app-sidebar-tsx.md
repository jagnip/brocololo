---
target: navigation shell
total_score: 22
max_score: 40
na_heuristics: 
p0_count: 1
p1_count: 2
target_identity: "file:/Users/jagoda/.paseo/worktrees/3cqrlwxo/uneven-pelican/components/app-sidebar.tsx"
target_fingerprint: "sha256:5fbee84a8a3f2025e6d19d195657cbd2ac34d88e051b2d51e9a771a5e095e01e"
target_path: /Users/jagoda/.paseo/worktrees/3cqrlwxo/uneven-pelican/components/app-sidebar.tsx
timestamp: 2026-12-28T21-40-23Z
slug: components-app-sidebar-tsx
---
Method: dual-agent (A: design review · B: detector + grep). Browser inspection skipped: no browser automation; app needs Clerk + DB.

Target: navigation shell (sidebar, topbar, breadcrumbs, switchers, route structure).

Heuristics 22/40 (Acceptable): status 2, real world 3, control 2, consistency 2, error prevention 3, recognition 2, efficiency 2, minimalist 3, recovery 2, help 1.

Specificity: content is product-specific; shell is a generic shadcn sidebar dashboard, not shaped by plan-weekly / shop-in-store / log-daily usage.

Priority issues:
- P0 Mobile wayfinding is hamburger + breadcrumb only: 2 taps top-left per switch, no back in standalone PWA, nothing in thumb zone. Fix: bottom tab bar + back/title/action header below lg.
- P1 Mobile header overflows ~375px (Catalog tabs clip Shopping items; plan week label ~50px).
- P1 Older plans and grocery lists unreachable (5-plan switcher; groceries switcher removed in 4388ec1; no View grocery list from plan).
- P2 Flat 8-item sidebar, no visible desktop collapse.
- P2 Copy drift: "Manage tab" empty state, List library vs Saved lists, Log empty state contradicts PRODUCT.md.
- P3 Stale topbar config held 2s across routes.

Detector: nav files clean; 2 false positives, 1 advisory (text-[10px]). Grep: zoom disabled (layout.tsx userScalable false), inputs 14px, no safe-area/viewport-fit/manifest/SW/apple icon, nav targets 36px, breadcrumb switcher ~20px, 768 vs 1024 breakpoint mismatch.
