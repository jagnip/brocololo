---
{
  "name": "Turniply",
  "description": "Existing meal planning and food logging interface",
  "colors": {
    "primary": "var(--primary)",
    "background": "var(--background)",
    "foreground": "var(--foreground)",
    "card": "var(--card)",
    "muted-foreground": "var(--muted-foreground)",
    "border": "var(--border)"
  },
  "typography": {
    "heading": {
      "fontFamily": "var(--font-display)",
      "fontSize": "var(--type-h1-size)",
      "fontWeight": "var(--type-h1-weight)",
      "lineHeight": "var(--type-h1-line-height)",
      "letterSpacing": "var(--type-h1-tracking)"
    },
    "body": {
      "fontFamily": "var(--font-sans)",
      "fontSize": "var(--type-body-size)",
      "fontWeight": "var(--type-body-weight)",
      "lineHeight": "var(--type-body-line-height)"
    }
  },
  "rounded": {
    "sm": "var(--radius-sm)",
    "md": "var(--radius-md)",
    "lg": "var(--radius-lg)"
  },
  "spacing": {
    "tight": "var(--spacing-tight)",
    "item": "var(--spacing-item)",
    "comfort": "var(--spacing-comfort)",
    "block": "var(--spacing-block)",
    "empty-x": "var(--spacing-empty-x)",
    "empty-y": "var(--spacing-empty-y)",
    "empty-section-y": "var(--spacing-empty-section-y)"
  },
  "theme": {
    "blocks": [
      {
        "selector": "@theme inline",
        "groups": [
          {
            "description": "Existing Tailwind aliases for semantic colors, font families, and radius utilities.",
            "use": "Expose the referenced runtime variables through the existing Tailwind utility names.",
            "status": "documented",
            "declarations": {
              "--color-background": "var(--background)",
              "--color-foreground": "var(--foreground)",
              "--font-sans": "var(--font-geist-sans)",
              "--font-mono": "var(--font-geist-mono)",
              "--font-display": "var(--font-quicksand)",
              "--color-sidebar-ring": "var(--sidebar-ring)",
              "--color-sidebar-border": "var(--sidebar-border)",
              "--color-sidebar-accent-foreground": "var(--sidebar-accent-foreground)",
              "--color-sidebar-accent": "var(--sidebar-accent)",
              "--color-sidebar-primary-foreground": "var(--sidebar-primary-foreground)",
              "--color-sidebar-primary": "var(--sidebar-primary)",
              "--color-sidebar-foreground": "var(--sidebar-foreground)",
              "--color-sidebar": "var(--sidebar)",
              "--color-chart-5": "var(--chart-5)",
              "--color-chart-4": "var(--chart-4)",
              "--color-chart-3": "var(--chart-3)",
              "--color-chart-2": "var(--chart-2)",
              "--color-chart-1": "var(--chart-1)",
              "--color-muted-chart-5": "var(--muted-chart-5)",
              "--color-muted-chart-4": "var(--muted-chart-4)",
              "--color-muted-chart-3": "var(--muted-chart-3)",
              "--color-muted-chart-2": "var(--muted-chart-2)",
              "--color-muted-chart-1": "var(--muted-chart-1)",
              "--color-portion-chart-8": "var(--portion-chart-8)",
              "--color-portion-chart-7": "var(--portion-chart-7)",
              "--color-portion-chart-6": "var(--portion-chart-6)",
              "--color-portion-chart-5": "var(--portion-chart-5)",
              "--color-portion-chart-4": "var(--portion-chart-4)",
              "--color-portion-chart-3": "var(--portion-chart-3)",
              "--color-portion-chart-2": "var(--portion-chart-2)",
              "--color-portion-chart-1": "var(--portion-chart-1)",
              "--color-ring": "var(--ring)",
              "--color-input": "var(--input)",
              "--color-border": "var(--border)",
              "--color-destructive": "var(--destructive)",
              "--color-destructive-foreground": "var(--destructive-foreground)",
              "--color-accent-foreground": "var(--accent-foreground)",
              "--color-accent": "var(--accent)",
              "--color-muted-foreground": "var(--muted-foreground)",
              "--color-muted": "var(--muted)",
              "--color-secondary-foreground": "var(--secondary-foreground)",
              "--color-secondary": "var(--secondary)",
              "--color-primary-foreground": "var(--primary-foreground)",
              "--color-primary": "var(--primary)",
              "--color-popover-foreground": "var(--popover-foreground)",
              "--color-popover": "var(--popover)",
              "--color-card-foreground": "var(--card-foreground)",
              "--color-card": "var(--card)",
              "--color-premium": "var(--premium)",
              "--color-premium-foreground": "var(--premium-foreground)",
              "--color-category-produce": "var(--category-produce)",
              "--color-category-produce-foreground": "var(--category-produce-foreground)",
              "--color-category-dairy": "var(--category-dairy)",
              "--color-category-dairy-foreground": "var(--category-dairy-foreground)",
              "--color-category-dinner": "var(--category-dinner)",
              "--color-category-dinner-foreground": "var(--category-dinner-foreground)",
              "--color-category-lunch": "var(--category-lunch)",
              "--color-category-lunch-foreground": "var(--category-lunch-foreground)",
              "--color-category-protein-poultry": "var(--category-protein-poultry)",
              "--color-category-protein-poultry-foreground": "var(--category-protein-poultry-foreground)",
              "--color-category-protein-fish": "var(--category-protein-fish)",
              "--color-category-protein-fish-foreground": "var(--category-protein-fish-foreground)",
              "--color-category-protein-red-meat": "var(--category-protein-red-meat)",
              "--color-category-protein-red-meat-foreground": "var(--category-protein-red-meat-foreground)",
              "--color-category-protein-vegetarian": "var(--category-protein-vegetarian)",
              "--color-category-protein-vegetarian-foreground": "var(--category-protein-vegetarian-foreground)",
              "--radius-sm": "calc(var(--radius) - 4px)",
              "--radius-md": "calc(var(--radius) - 2px)",
              "--radius-lg": "var(--radius)",
              "--radius-xl": "calc(var(--radius) + 4px)",
              "--radius-2xl": "calc(var(--radius) + 8px)",
              "--radius-3xl": "calc(var(--radius) + 12px)",
              "--radius-4xl": "calc(var(--radius) + 16px)"
            }
          },
          {
            "description": "Spacing — recipes list + recipe detail primitives (described by UI element).",
            "use": "Spacing — recipes list + recipe detail primitives (described by UI element).",
            "status": "documented",
            "comment": "Spacing — recipes list + recipe detail primitives (described by UI element).",
            "declarations": {
              "--spacing-gutter": "1rem",
              "--spacing-block": "1rem",
              "--spacing-item": "0.5rem",
              "--spacing-tight": "0.25rem",
              "--spacing-comfort": "0.75rem",
              "--spacing-cozy": "0.375rem",
              "--spacing-nest": "0.5rem",
              "--spacing-sheet": "1rem",
              "--spacing-card-x": "1rem",
              "--spacing-card-y": "0.75rem"
            }
          },
          {
            "description": "Empty-state block padding: horizontal, page-scale vertical and section-scale vertical.",
            "use": "EmptyState only. empty-x is the horizontal padding of the page and section blocks, empty-y the vertical padding of a page-size block, empty-section-y the vertical padding of a section-size block.",
            "status": "documented",
            "comment": "Spacing — empty-state blocks (EmptyState).",
            "declarations": {
              "--spacing-empty-x": "1.5rem",
              "--spacing-empty-y": "3.5rem",
              "--spacing-empty-section-y": "2rem"
            }
          },
          {
            "description": "Rose-tinted elevation shadows (NomNom mockup pattern).",
            "use": "Rose-tinted elevation shadows (NomNom mockup pattern).",
            "status": "documented",
            "comment": "Rose-tinted elevation shadows (NomNom mockup pattern).",
            "declarations": {
              "--shadow-rose-sm": "0 1px 2px 0 color-mix(in oklch, var(--rose-100) 60%, transparent)",
              "--shadow-rose-md": "0 4px 6px -1px color-mix(in oklch, var(--rose-100) 70%, transparent)",
              "--shadow-rose-lg": "0 10px 15px -3px color-mix(in oklch, var(--rose-100) 80%, transparent)",
              "--shadow-rose-xl": "0 20px 25px -5px color-mix(in oklch, var(--rose-100) 90%, transparent)"
            }
          }
        ]
      },
      {
        "selector": ":root",
        "groups": [
          {
            "description": "NomNom brand palette — rose primary, slate neutrals, warm canvas. Slightly desaturated vs original: softer chips/buttons (mockup “6 items” reference).",
            "use": "NomNom brand palette — rose primary, slate neutrals, warm canvas. Slightly desaturated vs original: softer chips/buttons (mockup “6 items” reference).",
            "status": "documented",
            "comment": "NomNom brand palette — rose primary, slate neutrals, warm canvas. Slightly desaturated vs original: softer chips/buttons (mockup “6 items” reference).",
            "declarations": {
              "--rose-50": "oklch(0.969 0.012 12.4)",
              "--rose-100": "oklch(0.941 0.024 12.4)",
              "--rose-300": "oklch(0.815 0.098 11.6)",
              "--rose-400": "oklch(0.72 0.165 13.4)",
              "--rose-500": "oklch(0.67 0.2 15)"
            }
          },
          {
            "description": "Typography presets — Quicksand display headings, bolder scale per mockup.",
            "use": "Existing type-h1 page titles, type-h2 section headings, type-h3 sidebar wordmark, and type-body/type-body-relaxed copy utilities in app/globals.css.",
            "status": "documented",
            "comment": "Typography presets — Quicksand display headings, bolder scale per mockup.",
            "declarations": {
              "--type-h1-size": "1.875rem",
              "--type-h1-line-height": "2.25rem",
              "--type-h1-weight": "700",
              "--type-h1-tracking": "-0.02em",
              "--type-h2-size": "1.25rem",
              "--type-h2-line-height": "1.75rem",
              "--type-h2-weight": "700",
              "--type-h2-tracking": "-0.01em",
              "--type-h3-size": "1.125rem",
              "--type-h3-line-height": "1.5rem",
              "--type-h3-weight": "700",
              "--type-h3-tracking": "0em",
              "--type-body-size": "0.875rem",
              "--type-body-line-height": "1.25rem",
              "--type-body-weight": "400",
              "--type-body-tracking": "0em",
              "--type-body-relaxed-line-height": "1.625rem"
            }
          },
          {
            "description": "Role presets: group label (Geist), item title (Quicksand), metric value (Geist, fixed-width digits).",
            "use": "Role presets: group label (Geist), item title (Quicksand), metric value (Geist, fixed-width digits).",
            "status": "documented",
            "comment": "Role presets: group label (Geist), item title (Quicksand), metric value (Geist, fixed-width digits).",
            "declarations": {
              "--type-label-size": "0.875rem",
              "--type-label-line-height": "1.25rem",
              "--type-label-weight": "600",
              "--type-title-size": "1rem",
              "--type-title-line-height": "1.5rem",
              "--type-title-weight": "600",
              "--type-metric-size": "1.125rem",
              "--type-metric-line-height": "1.5rem",
              "--type-metric-weight": "600"
            }
          },
          {
            "description": "11px floor: the smallest readable size, reserved for uppercase/micro tokens.",
            "use": "Existing type-overline field labels and column headings, type-caption metadata and helper lines, and type-micro compact instruction-step labels in app/globals.css.",
            "status": "documented",
            "comment": "11px floor: the smallest readable size, reserved for uppercase/micro tokens.",
            "declarations": {
              "--type-overline-size": "0.6875rem",
              "--type-overline-line-height": "1rem",
              "--type-overline-weight": "600",
              "--type-overline-tracking": "0.06em",
              "--type-caption-size": "0.75rem",
              "--type-caption-line-height": "1rem",
              "--type-caption-weight": "400",
              "--type-caption-tracking": "0em",
              "--type-micro-size": "0.6875rem",
              "--type-micro-line-height": "1",
              "--type-micro-weight": "500",
              "--type-micro-tracking": "0em"
            }
          },
          {
            "description": "Existing runtime tokens.",
            "use": "Preserve existing consumers; detailed per-role usage is unresolved.",
            "status": "unresolved",
            "declarations": {
              "--radius": "0.625rem",
              "--background": "oklch(0.992 0.008 350)",
              "--foreground": "oklch(0.372 0.044 257.3)",
              "--card": "oklch(1 0 0)",
              "--card-foreground": "oklch(0.279 0.041 260.3)",
              "--popover": "oklch(1 0 0)",
              "--popover-foreground": "oklch(0.279 0.041 260.3)",
              "--primary": "var(--rose-400)",
              "--primary-foreground": "oklch(1 0 0)"
            }
          },
          {
            "description": "Neutral controls plus existing muted and accent color pairs.",
            "use": "Secondary supplies buttons, selects, and outline labels; detailed muted/accent role guidance is unresolved.",
            "status": "unresolved",
            "comment": "Neutral chip — used by buttons, selects, outline labels (not badges).",
            "declarations": {
              "--secondary": "oklch(0.962 0.004 247.9)",
              "--secondary-foreground": "oklch(0.52 0.042 257.4)",
              "--muted": "oklch(0.984 0.003 247.9)",
              "--muted-foreground": "oklch(0.554 0.046 257.4)",
              "--accent": "var(--rose-50)",
              "--accent-foreground": "var(--rose-500)"
            }
          },
          {
            "description": "Muted crimson — hue shifted from rose primary (~13) so delete/error stays distinct from CTAs.",
            "use": "Muted crimson — hue shifted from rose primary (~13) so delete/error stays distinct from CTAs.",
            "status": "documented",
            "comment": "Muted crimson — hue shifted from rose primary (~13) so delete/error stays distinct from CTAs.",
            "declarations": {
              "--destructive": "oklch(0.60 0.13 25)",
              "--destructive-foreground": "oklch(1 0 0)"
            }
          },
          {
            "description": "Structural/form borders plus existing chart and sidebar color values.",
            "use": "Structural and form borders share rose-100; detailed chart-series and sidebar role guidance is unresolved.",
            "status": "unresolved",
            "comment": "All structural + form borders share rose-100.",
            "declarations": {
              "--border": "var(--rose-100)",
              "--input": "var(--border)",
              "--ring": "var(--rose-100)",
              "--chart-1": "oklch(0.646 0.222 41.116)",
              "--chart-2": "oklch(0.6 0.118 184.704)",
              "--chart-3": "oklch(0.398 0.07 227.392)",
              "--chart-4": "oklch(0.828 0.189 84.429)",
              "--chart-5": "oklch(0.769 0.188 70.08)",
              "--muted-chart-1": "color-mix(in oklch, var(--chart-1) 88%, var(--muted) 12%)",
              "--muted-chart-2": "color-mix(in oklch, var(--chart-2) 88%, var(--muted) 12%)",
              "--muted-chart-3": "color-mix(in oklch, var(--chart-3) 88%, var(--muted) 12%)",
              "--muted-chart-4": "color-mix(in oklch, var(--chart-4) 88%, var(--muted) 12%)",
              "--muted-chart-5": "color-mix(in oklch, var(--chart-5) 88%, var(--muted) 12%)",
              "--sidebar": "oklch(1 0 0)",
              "--sidebar-foreground": "oklch(0.372 0.044 257.3)",
              "--sidebar-primary": "var(--rose-400)",
              "--sidebar-primary-foreground": "oklch(1 0 0)",
              "--sidebar-accent": "var(--rose-50)",
              "--sidebar-accent-foreground": "var(--rose-500)",
              "--sidebar-border": "var(--border)",
              "--sidebar-ring": "var(--rose-100)"
            }
          },
          {
            "description": "Premium / violet promo surfaces (mockup sidebar upsell).",
            "use": "Premium / violet promo surfaces (mockup sidebar upsell).",
            "status": "documented",
            "comment": "Premium / violet promo surfaces (mockup sidebar upsell).",
            "declarations": {
              "--premium": "oklch(0.969 0.016 293.8)",
              "--premium-foreground": "oklch(0.491 0.27 292.6)"
            }
          },
          {
            "description": "Meal / category accent colors — semantic, not brand primary.",
            "use": "Meal / category accent colors — semantic, not brand primary.",
            "status": "documented",
            "comment": "Meal / category accent colors — semantic, not brand primary.",
            "declarations": {
              "--category-produce": "oklch(0.962 0.044 156.7)",
              "--category-produce-foreground": "oklch(0.527 0.154 150.1)",
              "--category-dairy": "oklch(0.969 0.016 293.8)",
              "--category-dairy-foreground": "oklch(0.606 0.25 292.7)",
              "--category-dinner": "oklch(0.954 0.038 75.2)",
              "--category-dinner-foreground": "oklch(0.646 0.222 41.1)",
              "--category-lunch": "oklch(0.932 0.032 255.6)",
              "--category-lunch-foreground": "oklch(0.546 0.245 262.9)"
            }
          },
          {
            "description": "Ingredient-icon palette for the logo mark (TurniplyMark), matching public/icons/ingredients.",
            "use": "Ingredient-icon palette for the logo mark (TurniplyMark), matching public/icons/ingredients.",
            "status": "documented",
            "comment": "Ingredient-icon palette for the logo mark (TurniplyMark), matching public/icons/ingredients.",
            "declarations": {
              "--icon-leaf": "oklch(0.680 0.141 134.5)",
              "--icon-ink": "oklch(0.333 0.043 19.6)",
              "--icon-pale": "oklch(0.927 0.019 356.4)",
              "--icon-blush": "oklch(0.804 0.080 29.6)",
              "--icon-highlight": "oklch(1.000 0 0)"
            }
          },
          {
            "description": "Recipe-card protein groups — rose / green / yellow / blue pastels.",
            "use": "Recipe-card protein groups — rose / green / yellow / blue pastels.",
            "status": "documented",
            "comment": "Recipe-card protein groups — rose / green / yellow / blue pastels.",
            "declarations": {
              "--category-protein-red-meat": "var(--rose-50)",
              "--category-protein-red-meat-foreground": "var(--rose-500)",
              "--category-protein-vegetarian": "oklch(0.96 0.04 155)",
              "--category-protein-vegetarian-foreground": "oklch(0.52 0.14 150)",
              "--category-protein-poultry": "oklch(0.96 0.04 95)",
              "--category-protein-poultry-foreground": "oklch(0.55 0.12 85)",
              "--category-protein-fish": "oklch(0.94 0.03 250)",
              "--category-protein-fish-foreground": "oklch(0.5 0.12 250)"
            }
          },
          {
            "description": "Portion split chart — NomNom hues at chart-tuned lightness (not badge fills/text).",
            "use": "Portion split chart — NomNom hues at chart-tuned lightness (not badge fills/text).",
            "status": "documented",
            "comment": "Portion split chart — NomNom hues at chart-tuned lightness (not badge fills/text).",
            "declarations": {
              "--portion-chart-1": "oklch(0.74 0.15 13)",
              "--portion-chart-2": "oklch(0.72 0.12 250)",
              "--portion-chart-3": "oklch(0.74 0.13 150)",
              "--portion-chart-4": "oklch(0.77 0.13 88)",
              "--portion-chart-5": "oklch(0.73 0.14 293)",
              "--portion-chart-6": "oklch(0.75 0.14 41)",
              "--portion-chart-7": "oklch(0.73 0.11 195)",
              "--portion-chart-8": "oklch(0.74 0.13 330)"
            }
          },
          {
            "description": "Scrollbars — thin, muted chrome in the same family as borders (never loud).",
            "use": "Scrollbars — thin, muted chrome in the same family as borders (never loud).",
            "status": "documented",
            "comment": "Scrollbars — thin, muted chrome in the same family as borders (never loud).",
            "declarations": {
              "--scrollbar-size": "6px",
              "--scrollbar-thumb": "color-mix(in oklch, var(--muted-foreground) 28%, transparent)",
              "--scrollbar-thumb-hover": "color-mix(in oklch, var(--muted-foreground) 48%, transparent)",
              "--scrollbar-track": "transparent"
            }
          }
        ]
      },
      {
        "selector": ".dark",
        "groups": [
          {
            "description": "Dark-mode values for the same runtime roles as :root; inherited tokens remain unchanged.",
            "use": "Preserve existing consumers; detailed per-role usage is unresolved.",
            "status": "unresolved",
            "declarations": {
              "--background": "oklch(0.18 0.02 260)",
              "--foreground": "oklch(0.984 0.003 247.9)",
              "--card": "oklch(0.22 0.025 260)",
              "--card-foreground": "oklch(0.984 0.003 247.9)",
              "--popover": "oklch(0.22 0.025 260)",
              "--popover-foreground": "oklch(0.984 0.003 247.9)",
              "--primary": "var(--rose-400)",
              "--primary-foreground": "oklch(1 0 0)",
              "--secondary": "oklch(0.26 0.03 260)",
              "--secondary-foreground": "oklch(0.72 0.04 256.8)",
              "--muted": "oklch(0.28 0.03 260)",
              "--muted-foreground": "oklch(0.704 0.04 256.8)",
              "--accent": "oklch(0.32 0.04 15)",
              "--accent-foreground": "var(--rose-400)"
            }
          },
          {
            "description": "Slightly lighter crimson for dark surfaces; still redder than rose primary.",
            "use": "Slightly lighter crimson for dark surfaces; still redder than rose primary.",
            "status": "documented",
            "comment": "Slightly lighter crimson for dark surfaces; still redder than rose primary.",
            "declarations": {
              "--destructive": "oklch(0.70 0.10 25)",
              "--destructive-foreground": "oklch(0.98 0.01 25)"
            }
          },
          {
            "description": "Dark-mode borders, focus ring, chart, sidebar, premium, and category overrides.",
            "use": "Preserve the corresponding light-mode roles and existing dark border opacity; detailed per-role guidance is unresolved.",
            "status": "unresolved",
            "comment": "rose-100 at one shared opacity for every border token in dark mode.",
            "declarations": {
              "--border": "oklch(0.941 0.024 12.4 / 20%)",
              "--input": "var(--border)",
              "--ring": "oklch(0.45 0.08 15)",
              "--chart-1": "oklch(0.488 0.243 264.376)",
              "--chart-2": "oklch(0.696 0.17 162.48)",
              "--chart-3": "oklch(0.769 0.188 70.08)",
              "--chart-4": "oklch(0.627 0.265 303.9)",
              "--chart-5": "oklch(0.645 0.246 16.439)",
              "--muted-chart-1": "color-mix(in oklch, var(--chart-1) 88%, var(--muted) 12%)",
              "--muted-chart-2": "color-mix(in oklch, var(--chart-2) 88%, var(--muted) 12%)",
              "--muted-chart-3": "color-mix(in oklch, var(--chart-3) 88%, var(--muted) 12%)",
              "--muted-chart-4": "color-mix(in oklch, var(--chart-4) 88%, var(--muted) 12%)",
              "--muted-chart-5": "color-mix(in oklch, var(--chart-5) 88%, var(--muted) 12%)",
              "--sidebar": "oklch(0.22 0.025 260)",
              "--sidebar-foreground": "oklch(0.984 0.003 247.9)",
              "--sidebar-primary": "var(--rose-400)",
              "--sidebar-primary-foreground": "oklch(1 0 0)",
              "--sidebar-accent": "oklch(0.32 0.04 15)",
              "--sidebar-accent-foreground": "var(--rose-400)",
              "--sidebar-border": "var(--border)",
              "--sidebar-ring": "oklch(0.45 0.08 15)",
              "--premium": "oklch(0.28 0.06 293)",
              "--premium-foreground": "oklch(0.75 0.15 293)",
              "--category-produce": "oklch(0.28 0.05 156)",
              "--category-produce-foreground": "oklch(0.75 0.12 156)",
              "--category-dairy": "oklch(0.28 0.06 293)",
              "--category-dairy-foreground": "oklch(0.75 0.15 293)",
              "--category-dinner": "oklch(0.28 0.05 75)",
              "--category-dinner-foreground": "oklch(0.75 0.12 75)",
              "--category-lunch": "oklch(0.28 0.05 255)",
              "--category-lunch-foreground": "oklch(0.75 0.12 255)",
              "--category-protein-red-meat": "oklch(0.32 0.04 15)",
              "--category-protein-red-meat-foreground": "var(--rose-400)",
              "--category-protein-vegetarian": "oklch(0.28 0.05 155)",
              "--category-protein-vegetarian-foreground": "oklch(0.75 0.12 150)",
              "--category-protein-poultry": "oklch(0.28 0.05 95)",
              "--category-protein-poultry-foreground": "oklch(0.75 0.12 95)",
              "--category-protein-fish": "oklch(0.28 0.05 250)",
              "--category-protein-fish-foreground": "oklch(0.75 0.12 250)"
            }
          },
          {
            "description": "Dark-mode values for the same runtime roles as :root; inherited tokens remain unchanged.",
            "use": "Preserve existing consumers; detailed per-role usage is unresolved.",
            "status": "unresolved",
            "declarations": {
              "--portion-chart-1": "oklch(0.62 0.15 13)",
              "--portion-chart-2": "oklch(0.60 0.12 250)",
              "--portion-chart-3": "oklch(0.62 0.13 150)",
              "--portion-chart-4": "oklch(0.65 0.13 88)",
              "--portion-chart-5": "oklch(0.61 0.14 293)",
              "--portion-chart-6": "oklch(0.63 0.14 41)",
              "--portion-chart-7": "oklch(0.61 0.11 195)",
              "--portion-chart-8": "oklch(0.62 0.13 330)"
            }
          }
        ]
      }
    ]
  }
}
---

# Turniply Design System

## Start Here

For every new screen or UI change, follow [the build workflow](docs/design-system-build.md), then consult [component contracts](docs/design-system-components.md) and [product patterns](docs/design-system-patterns.md). Machine-readable contracts for all 45 primitive modules live in `design-system/`, outside the immutable primitive folder. The [audit](docs/design-system-review.md) records existing debt and unresolved decisions; observed legacy code is not permission to repeat a violation. `npm run design:check` verifies contracts, tokens and generated-theme parity. Appearance is preserved, not redesigned.

## Overview

Preserve the incumbent visual identity: rose accents, light canvas, slate text, rounded controls, Quicksand headings, and Geist body text. The frontmatter token data is authoritative for all runtime theme values, including dark mode; `scripts/ds-theme.ts` generates `app/theme.generated.css` without changing the existing visual direction.

## Colors

Use semantic Tailwind roles backed by CSS variables: `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `muted-foreground`, `border`, and `destructive`. Preserve existing category and nutrition palettes. Do not introduce one-off color values.

## Typography

Use one preset per role from `app/globals.css`; do not set font size, weight, case or tracking locally.

- `type-h2`: section heading, Quicksand. Pages have no in-page title, because the header names the page. `type-h3` is only for the sidebar wordmark.
- `type-title`: card, row and empty-state titles, Quicksand.
- `type-label`: group label over a cluster of rows, in sentence case with muted foreground.
- `type-overline`: the eyebrow, the only uppercase style. Geist 11px, 600, 0.06em tracking, muted foreground. Use it for form field labels, matrix column headers and ingredient group headings.
- `type-body`: body and form text. `type-caption`: meta and descriptions, muted. `type-metric`: headline numbers, tabular.

Forms:

- The field roles and shared rules below are implemented in the field primitives themselves (Input, Textarea, Select, SearchableSelect, SearchableSelectWithAction, MultipleSelector, TextField, the search group, DatePicker and DateField). Never restyle a field per caller to reach them; if a field drifts, fix its primitive.
- Field roles: Entry (Input, Textarea, TextField, search and stepper) and Choice (selectors, date and multi-select triggers) are 36px high with a fine pointer; Inline controls are 32px. All are 44px with a coarse pointer. Audience count remains a Button.
- Hero Entry: `FieldGroup variant="hero"` is 48px high (56px with a coarse pointer) with `rounded-lg` and the submit Button inside the shell. Use it only for a single-field hero form, currently the landing page access request. Its invalid state is the destructive border via `isInvalid`, shared with the default variant.
- Fields use 14px text with a fine pointer and 16px with a coarse pointer, regular foreground values, muted regular placeholders, `bg-card` and `border-input` in both themes, and no hover tint. Focus belongs to the outer box: primary border and 3px primary ring at 25% opacity. The calories active-target border is primary.
- Field text versus button text: a control that shows a chosen value is a field, whatever it is built from. Selects, date pickers, date-range triggers and the Log person/date triggers (phone stepper button and the 768px+ combined trigger) use field text, even when composed from `Button`. Button text (14px on every pointer, medium weight, secondary foreground) is only for actions and for Tabs, SegmentedControl and filter buttons. Inside a field, separators such as the middot stay muted; the values themselves are foreground.
- Focus is one recipe on every interactive control, not only fields: a primary edge (border, or a 1px outline where the control has no border) plus a 3px primary ring at 25% opacity. Parents must not clip it (no `overflow-hidden` around segments). The `ring` token keeps its decorative uses (outline-button hover border, active tab, checked checkbox) and is not the focus colour.
- Every field label is `Label` or `FormLabel`, which renders the eyebrow. Do not override its size, case or colour. The one exception is a Hero Entry, whose `Label` is visually hidden (`sr-only`) because the headline and an example placeholder already name the field.
- Mark optional fields with the `optional` prop, never with "(optional)" in the text. Its sentence-case, muted caption marker is the only exception to the eyebrow.
- Typed values, units after a control (meals, default portions, kcal) and person names use body text in foreground colour, not muted.
- Placeholders are muted, regular weight, and only give examples ("e.g. Lidl, Tesco"). Never repeat the label ("Enter calories").
- Field descriptions use `type-caption` muted.
- Checkbox and switch rows use a native `<label>` wrapping the control, not `Label`: `flex cursor-pointer items-center gap-item type-body text-foreground select-none pointer-coarse:min-h-11`, so the whole row is a 44px touch target. Use `items-start` only when the row has a caption under its text. Their selected state changes colour, never weight.
- Every action in a dropdown or select menu has a leading 16px icon: `Plus` add/create, `Pencil` edit/rename, `Trash2` delete, otherwise the icon the same action uses elsewhere. Value options (people, units, categories, layouts) have no icon.
- Errors colour the label destructive through `FormLabel`.
- Nutrition readouts (kcal, fat, carbs, protein) use the outline Badge. Do not use the rose default badge for numbers.

Keep numerical nutrition values tabular.

Badges across the app inherit the Badge primitive's text-xs, semibold typography, including nested text and per-person ingredient shares. Do not override badge font size, weight, or line height locally. Preserve semantic variants, muted details, and tabular numerals where relevant. Do not introduce an icon-only badge variant.

## Layout

Grocery filter bars use `pt-1 pb-4`; category sections are 24px apart, with `gap-item` between headings and rows and between rows. Saved lists use an index followed by a detail page. Supermarket layouts belong to a person; Default is shared and read-only.

Ingredient item cards use the Rail layout: a centered icon, title and optional description in the header, with existing task controls at the trailing edge. Headers use `p-comfort`, `gap-comfort` and 28px icons inside `size-10` wrappers. Supporting information sits in a muted, bordered footer: grocery quantities and recipe badges, or catalog nutrition from 768px. Hide catalog nutrition below that width; shopping items and saved-list items have no empty footer. Grocery notes and substitutions retain their separate lower section. The supermarket link uses the existing outline icon button, revealed on hover or keyboard focus and always visible to coarse pointers. Preserve all existing actions, permissions, selection and saving behavior.

Groceries, catalog, saved-list items and their browse/library rows show `Description · Brand` below the name without parentheses, using muted `type-body` and a 2px (`space-y-0.5`) title-to-description gap. Capitalize the first letter of each part for display only; preserve the rest of its casing and the stored values. Omit missing parts and the entire line when both are absent. Cards without either part use compact headers (`min-h-12 py-1`), retaining horizontal padding, footer spacing, and touch targets. Preserve custom grocery labels rather than rewriting stored text. Omit default buying quantities from the catalog list, retaining them in the editor and grocery workflow.

Use the existing `page-container` and Tailwind spacing scale (one unit = 0.25rem), plus named spacing tokens above. Existing layouts use wrapping flex controls and responsive meal grids. Mobile uses the five-tab shell with hierarchical back links; desktop supports expanded and icon-only sidebar navigation. More always opens its Catalog/Settings choice page. Reuse `MobileSectionLinks` for existing secondary shortcuts and `TopbarConfigController` for header content.

Meal Plan and Log are peer destinations. Meal Plan owns household meal editing, dates, deletion, and grocery generation. Log owns person/day selection and actual intake, independent of a plan. Log uses Day and weekly Summary views; matching planned meals are optional suggestions, never recorded intake. Breadcrumbs identify the destination; omit duplicate page titles, descriptions, and counterpart buttons. Use the sidebar to move between destinations. Do not duplicate navigation as Manage/Track tabs.

Log Day keeps Usuals and Planned meals to one row each on phones. Below 768px each is a heading above a single sideways-scrolling row that bleeds to the page gutter: Usuals uses the existing ButtonGroup chips with a 16px swipe zone above and below them, and Planned meals uses the existing 256px-wide pool cards; hold a card to drag it into Log. From 768px Usuals chips wrap and Planned meals keep their grid. At every width the Choose usuals menu button sits beside the Usuals heading, so it never scrolls with the chips. Planned meals have no fold on any width. Rejected on phones: a collapsible card for Usuals and Planned meals (extra tap for daily logging) and an always-open list per usual (grows by a row per usual).

Adding a meal to Log is one step. Add opens a task panel titled "Add to {meal}" ("Edit {meal}" for a logged meal) with the description "Choose a recipe or add ingredients." An optional Meal field searches recipes only; ingredients are added as rows. Picking a recipe replaces the rows, clearing the field keeps them as a custom meal, and `Name it "…"` names one. An unnamed meal reads "Custom {meal}". The footer holds Cancel and the primary action, "Add to {meal}" or "Update meal". Nothing reaches the log until that action; Cancel, close and Escape discard the draft without a confirmation. Usuals and Planned meals still log in one tap. Ingredient rows are two lines: the ingredient on the full width, then the amount and unit as one joined control with delete at the trailing edge. A row error outlines each invalid field and names what's missing, for example "Select an ingredient and an amount". Rejected: a pick step before the editor, a Meal field that also searches ingredients, a "Recipe or ingredient" label, and a separate name input.

Date-based Log navigation sits below the Day/Summary tabs and never moves when the view or day changes. Below 768px it is a person Select (avatar and name) with a stepper to its right: previous, a fixed-width date or range button that opens the calendar, next. From 768px it is one fixed-width trigger (avatar, name, date) that opens a popover with a searchable Person list beside the calendar; the list fills the calendar's height, and the search box appears from 7 people and matches word starts without regard to accents. Today is a separate button after the arrows in Day view, shown only on another day (inside the calendar on phones). Picking a person or date closes the panel. Calendars start on Monday. Arrows are unbounded and step by the range length in Summary; ranges over 92 days are refused with a toast. Empty member names read "You" for self or "Family member N". Print is a header action in Summary, not a toolbar control. The navigation stays operable while the day loads.

Rolling meals remains at `/storage` and is labeled Rolling meals in navigation and breadcrumbs. Show cooked and planned meals together in a responsive ledger with status badges, meal counts and audience avatars. A meal is one planned occurrence regardless of audience size. Show up to three avatars and a +N control for the remaining names; use household-wide initials and identify people by ID. Desktop shows source information, row actions, selection checkboxes and Select all. Mobile omits the source and uses thumbnail or long-press selection, a contextual header and floating Select all. Bulk removal discards cooked inventory and stops planned meals from rolling; explain both effects before confirmation. Adjust is available only where its mutation can safely target the selected quantity.

Meal Plan's cooking checklist sits above the unchanged daily planner. Group unique meals under Breakfast, Lunch, and Dinner, with three columns on desktop and stacked groups on mobile. Rows contain only a Checkbox, small thumbnail, meal name, and planned-slot count. Group counts show unique meals left to cook; partially checked meals count until all matching slots are checked. Omit an overall heading, progress count, helper text, row subtitles, and Reset/Hide controls. Checking a row updates all matching slots in the current plan; partial completion uses an indeterminate checkbox. Checked rows stay in place with muted text and grayscale thumbnails. Reuse the existing daily-card checked state without changing card markup or styling.

Rolling meals initialize once from the four newest created plans' unused scheduled meals and Storage meal counts. The newest plan containing a meal identity determines rollover: fully completed scheduled groups with no Storage suppress matching older meals, partial groups roll only unfinished scheduled quantities, and positive Storage remains available. Unchecking a completed meal recalculates this behavior without persisted completion metadata. Repository recipes use recipe ID identity; custom meals use meal type, normalized name, and ingredients. Placement uses the new plan's eaters. Keep the selector and editable meal counts, omit the import button, and preserve user removals during regeneration. Custom rolling meals stay in their source meal type and behave as non-batch repeats. Batch recipe entries expose an unchecked-by-default Already cooked checkbox, meaning 10 minutes preparation and total time. Already cooked takes precedence over Rolled over in the card metadata rail. Grocery selection offers fresh quantities checked by default and rolled-over/already-cooked quantities unchecked but selectable, including custom meals. Keep these sources separate when the same meal has both, and include available quantities only on explicit opt-in. Storage is editable for all batch recipes except Already cooked batches. Recipe slots may include anonymous extra portions: each is one unadjusted base serving, included in ingredients, groceries, and cooking links, but excluded from meal counts, Storage, logs, nutrition, and rollover. Custom meals do not support extras.

Automatic generation puts any unscheduled remainder of an uncooked batch in Storage with its source meal's cooking audience. Scheduled meals plus Storage must equal the requested batch count; rolling batches use their remaining rolling count rather than the recipe default. Stored rolling meals count as allocated and must not be allocated again. Already cooked batches and non-batch repeats do not receive automatic Storage rows. Preserve existing Storage rows when filling empty slots.

Manual placement schedules only explicitly chosen slots for an uncooked batch; its remaining requested meals enter Storage with the placement audience rather than filling future slots. Adding another slot to that batch consumes Storage, preferring a row with the same audience. The existing batch badge is the only allocation feedback. Removing scheduled meals does not restore Storage.

New planner forms default all breakfasts and weekday lunches to the self household member (Jagoda in the current household). Weekend lunches and all dinners default to the whole household. These are initial selections only; preserve audience edits and saved-plan audiences.

Recipe preferences appear after Planner settings and before Ingredients in the editor, without a description. Each household member gets the existing SegmentedControl beside their name in a compact, aligned two-column layout, including on mobile. Use Lucide ThumbsDown for Avoid, Minus for Neutral, ThumbsUp for Like, and Heart for Love in square icon segments with accessible text and hover titles. Neutral means no stored row. Like and Love count toward a soft target of roughly half the repository recipe slots for each meal type and retain persistent bonuses averaged across all assigned eaters: Like contributes up to 0.875 points and Love up to 1.75. Existing filled recipe slots and generated batch continuations count toward the mix; custom meals do not. Recency and repeat scoring rotate recipes within the preferred category, while eligibility constraints and explicit rolling meals can override the target. Any eater's Avoid vetoes automatic selection, including rolling recipes, but manual placement and existing filled slots remain allowed. Generated batch continuations retain their source audience.

Recipe detail's People module replaces the Nutrition section beside the photos, retaining its mobile position. Show one Card per selected Cooking For member in household order, matching Meals to shop for: rounded-md corners, p-4 padding, no shadow, gap-3 between cards, and muted hover/focus-within surfaces. Each card's header pairs the person's medium-weight body name with a read-only secondary preference badge using the editor's icon and a visible Avoid, Like, or Love label in shared badge typography with muted text. Neutral preferences have no badge; retain the selected person's card and nutrition. The editor still offers Neutral. Below the header, show editable calories followed by fat, carbs, and protein without a Per serving caption; nutrition remains per serving. Keep the nutrition reset action beside People. Hide the entire card for members outside Cooking For, and restore it with its nutrition and saved preference when reselected. Cooking For continues to manage portions; omit the separate Preferences section. Preserve existing card tokens, wrapping controls, and long-name handling.

## Elevation & Depth

Rolling meals selected rows use the accent surface, with the border-color surface on hover only. Keyboard focus stays on the focused control's existing ring; do not apply the stronger hover tint through focus-within, because checkbox focus remains after a pointer click. The steady selected tint keeps selection visible when the pointer leaves. Outline and action-emphasis hover alternatives were rejected in favor of Tint in the rolling-meals prototype.

Planner cards use the dedicated metadata rail layout: image with selection and batch/Storage overlays, then a muted rail with New, Rolled over, or Already cooked on the left and the recipe time badge on the right. Already cooked takes precedence. This replaces the previous inline meal-description status pattern. Populated cards omit meal occasion and show household names in household order plus +N extra portions directly below the title. Custom meals show their named audience and New, without a time badge or extras. Cards, including empty slots, share the same height; titles truncate to one line, audiences may wrap independently, supporting ingredient content scrolls within available space, and actions remain bottom-aligned. Preserve existing checked states and actions.

Preserve existing `shadow-xs` and rose-tinted `shadow-rose-sm/md/lg/xl` tokens from `app/globals.css`. Do not add decorative elevation to page headers.

## Shapes

Custom-meal cards use the same card body structure as recipe cards: title, audience, and bottom-aligned actions. Do not show ingredient previews on either card type; keep custom ingredient editing inside the meal editor.

Planner card titles occupy exactly one line and truncate with an ellipsis. Keep the full meal name in the title attribute for hover; audience text can still wrap independently.

Exception to shared badge weight: the planner card batch badge keeps its scheduled position semibold, but the secondary "N in storage" suffix uses regular weight.

Planner card audience summaries use middots between household names and anonymous portions, without a plus sign: Jagoda · Nelson · 3 extra portions. Do not reserve empty second lines beneath short titles or audiences. Keep the cards compact and equal height, with the Remove meal action separated on the far right of the action row.

Use existing radius tokens and primitive defaults. Cards and dialogs use the existing rounded and bordered surface language.

## Components

- `TaskPanel`: task-focused overlay composing a bottom Drawer on phones and a 448px right Sheet on desktop. It has a title-row close action, header separator and optional action footer. Content goes in `TaskPanelSection`, padded `p-sheet` to match the header and footer; sections may be separated by full-width rules. The primary action sits in the footer and stays visible while the content scrolls: full width in the phone drawer, a regular button at the trailing edge of the desktop sheet, with Cancel before it. Actions that add to the content, such as Add ingredient, stay in the body below what they add to. Page action menus remain menus.
- Dialog and alert-dialog titles use `type-h2` from the primitive; header title and description sit `gap-item` (8px) apart.
- The dialog close button sits in `DialogHeader`'s title row, not in the corner: a 28px ghost icon button, the same height as the title line, so it centres on the title. Coarse pointers get a 44px target with negative margins so the glyph doesn't move. It is pulled 10px into the padding so the glyph sits 24px from the edge, and `DialogContent` has 16px top padding so the title's capitals sit about 24px from the top. Focus on open goes to the first field or action, not the close button. A dialog that hosts its own titled form and has no `DialogHeader` keeps a corner close button.
- `components/ui/`: immutable base primitives, including Sidebar, Button, Select, Tabs, AlertDialog, Skeleton, and Breadcrumbs. Exceptions: the field primitives listed under Forms, the Dialog and AlertDialog header/title slots, and the control foundations approved in the 2026-12-31 controls review (the shared focus recipe, menu-row and calendar touch text, Select popper position and width, the day-first date format, `surface-selected`, SegmentedControl, CheckboxWithLabel, Tabs, `ButtonGroup` and `FieldTrigger`) may be edited to implement those shared rules, and only those rules.
- `FieldTrigger`: the trigger of every popover Choice field (DatePicker, SearchableSelect, Log person/date). A Button with the field rules built in, a `leading` slot (avatar, swatch, icon) and a trailing `icon` (default `ChevronsUpDown`, `CalendarIcon` for dates). Callers set width only. Trailing field icons are full `muted-foreground`, never reduced opacity.
- `ButtonGroup` / `ButtonGroupText`: joins outline Buttons (and non-interactive text segments) into one bordered control. SegmentedControl and the Log Usuals chips are built on it; do not hand-copy the outline Button shell.
- Selected state (filter buttons, checkbox chips, SegmentedControl segments, active default Tabs) is the one `surface-selected` utility: ring border, accent background, accent foreground. Underlined `ViewTabs` keep their primary underline instead.
- `AppSidebar`: shared navigation with one active peer destination and mobile dismissal on selection.
- `TurniplyMark`: the logo, the ingredient-icon turnip (derived from `public/icons/ingredients/turnip.svg`) with a rose cap and a face, drawn in the icon set's style: flat fills, tapered `#4a2d2d` brush strokes, no outline. The cap is `--primary`; the leaves, ink, pale bulb, blush and highlights use the `--icon-leaf`, `--icon-ink`, `--icon-pale`, `--icon-blush` and `--icon-highlight` tokens, which hold the ingredient-icon palette. The leaves are 75% of the original so the face stays legible at 32–40px. In the app it is bare: sized by height (`h-*`), viewBox cropped to the drawing, no tile, background or shadow. Only the favicon (`app/icon.svg`) and the home-screen icon (`app/apple-icon.png`, 180px, full-bleed square) sit on a tile: the canvas colour (`--background`) with a `--rose-100` hairline on the favicon. These are static copies; keep them in sync with the component. Each leaf swings on its own: mirrored, the right leaf 70ms behind, sine easing, five fading swings (-9°, 6°, -4°, 2°, -1°) over 850ms with a slight skew at the first extremes. It plays every 12s (first after 3s) and on hover with a fine pointer, and not with reduced motion. Rejected for the logo: the flat "Buddy" turnip, a purple cap (reads as an ingredient, not the brand), closed happy eyes, an outline Sprout glyph in the rose tile, a turnip for the dot of the "i", a rose turnip with a check, and the CookingPot tile. Rejected tiles: white (no warmth), `--rose-50` and `--rose-100` (the pale bulb blends in), mint and cream (off-palette), and no tile (the bulb fades on dark browser tabs). Rejected for the motion: spring flick, whole-body hop, blink and continuous breeze.
- `PlanSwitcherSelect`: existing breadcrumb or in-page plan switching.
- `PlanEditor`: household meal arrangement and editing.
- `PlanBatchDialog`: scheduled batch summary and destructive outlined Remove batch action, opened from batch badges in Create and Manage plan. Storage editing is available for all batch recipes except Already cooked batches. Uncooked Storage quantities contribute to batch totals, cooking links, and grocery selection; cooked batches ignore Storage quantities.
- `PlanMealChecklist`: grouped cooking checklist composing Checkbox, Label, and existing recipe-image handling; derived from the editor's live plan.
- `LogDayViewController`: day-first actual intake with a weekly Summary view.
- `LogNavigationControls`: person and date navigation for the date-based Log, composing `Select`, `Popover`, `Command`, `Calendar`, `RangeCalendar`, `Avatar` and `Button`. `LogDayPersonToolbarControls` remains only for plan-owned logs.
- `PlanCurrentEmpty`: actionable no-plan state for Meal Plan and Groceries; Log remains actionable without a plan.
- `TopbarConfigController`: contextual breadcrumbs and actions.
- `ShareRecipePage`: public recipe page for people without the app, built from the recipe page's own gallery, instructions, notes and provider. One stand-in eater makes Portions the meal count and nutrition one standard portion; no household, preferences or log appear. Ingredient rows are read-only cards (icon, name over muted `Description · Brand`, the amount at the trailing edge, the note in a muted bordered footer), never inputs or unit dropdowns. Phones get a fixed Portions and nutrition summary bar; from 768px the Portions and Nutrition cards sit in a sticky column above the ingredients. The header carries the app logo and a breadcrumb with the recipe name.
- `RecipeShareDialog`: Share recipe from the recipe overflow menu, not shown for archived recipes. One active link per recipe, no expiry. Without a link it explains what people see and offers Create link. With a link it shows a read-only field, Stop sharing (no confirmation) on the left, Preview and Copy link on the right.
- `ImageUploader`: the recipe editor's Photos field. Each photo tile carries its actions on the photo: a `secondary` icon button with Trash2 (Remove photo) top-right, and a Set as cover button bottom-left. On the cover photo that button reads Cover, uses the `default` variant and `aria-pressed`, stays visible on every pointer, and does nothing when pressed; it is a button rather than a badge so the corner doesn't change size. With a fine pointer they appear on hover or keyboard focus; with a coarse pointer and below 768px they are always visible. Removing the cover promotes the first remaining photo. Rejected: a per-photo overflow menu (two taps per action) and a phone list of rows (small photos, long page).
- `PeopleSection`: recipe-detail household preferences and per-serving nutrition, composing `Card`, `NutritionPersonSummaryRow`, `Badge`, and `EditableCaloriesField` with the Meals to shop for card styling.
- `Catalog`: one category-sectioned list in aisle order, mixing ingredients and shopping items with shared search and category filters. A single Create item action opens a category-led form. Category-dependent fields sit at the end to prevent layout shifts. Kind-led creation and per-section in-context creation were rejected because they add an upfront type decision or crowd the list.
- `LandingPage`: the signed-out home page, which collects emails to notify people at launch rather than offering sign-up. A centred hero (`TurniplyMark` at `h-20` on its own, linked and labelled with the app name, with the idle wiggle every 6s via `turniply-mark-lively`, then 24px, the `type-h1` question, then 12px, the muted `type-body-relaxed` list of chores, then 20px, the foreground turn ("It's a part-time job…"), then 40px, the foreground line "It's free and almost ready.", then 12px, `AccessRequestForm`) with Sign in as a footer 32px from the bottom. `StampTrail` draws ingredient icons along the mouse or a dragging finger (the page disables panning, selection and callout), tosses a burst on a mouse click (a touch plants one stamp and dragging draws, with no burst), pops about 7 stamps one by one into the empty space around the content 700ms after load (never over the text or footer, and not cancelled by a cursor already on the page; the earlier wave through the text was rejected because it covered the copy), and rings the form with stamps when a request is sent. All trail motion is off for reduced motion. Each sign-up emails the owner and never creates an account. UI copy never says "waiting list".
- `EmptyState`: the only empty-collection treatment, composing `Button`: a dashed card with a grey Lucide icon, title, one-sentence description and at most one action, in `page`, `section` or `inline` size. Choose copy and action by kind (first use, no matches, completion, blocked) per [patterns](docs/design-system-patterns.md#empty-states). Slot placeholders, absent values, combobox no-results and print summaries do not use it. The validator rejects hand-built dashed empty blocks and `type-h1`.
- Recipe repository lifecycle: My recipes defaults to Active and exposes an Archived peer view using the existing Tabs primitive while preserving filters. Archiving is immediate and reversible from recipe detail. Archived recipes remain viewable and editable but cannot be selected for new planning or logging. Permanent deletion is only available for archived recipes and is blocked when a plan or log references the recipe.

Reuse these components; compose primitives rather than modifying `components/ui/`. Preserve their hover, focus, disabled, loading, and error patterns. Display saving feedback next to the page task. Background saves with no Save button (Meal Plan, Log, ticking grocery items, Saved lists) show `TopbarSaveStatus` in the header beside the page actions: a reserved 20px slot with a spinner while saving and a check for 1.5s after, plus "Saving…" / "Saved" text on desktop. Pages opt in with `TopbarConfig.autosave`. Never insert an in-flow status line, which shifts the page. Lists loading new results pulse in place, and explicit Save buttons change their own label to "Saving…".

Existing plan switchers keep their product-specific limits. Plan and Groceries expose history through their current All plans and Past lists destinations; reuse those routes rather than introducing a competing history pattern. Log remains a person/day journal, not plan management.

## Copy

Write short, plain sentences in sentence case. Address the reader as "you" and use contractions (can't, doesn't, couldn't). Don't use "we", "please" or exclamation marks. Say what happened or what to do next, never how the product feels. Field labels, placeholders and the optional marker follow the Forms rules under Typography.

- Errors are sentences that end with a period: "Couldn't {verb} {thing}. Try again." When reloading fixes the problem, end with "Reload and try again." Never write "Refresh", "Retry" or "Failed to". Never show internal names such as slot, pool, payload, migration, database, version or a unit code. When only support can fix it, say what failed and add "Contact support."
- Success toasts are short past-tense facts without a period: "Recipe created", "List saved". A toast that is a full sentence ends with a period.
- Pending labels put the verb before the ellipsis character: "Saving…", "Suggesting meals…". Never type three dots.
- Confirmation titles name the action and the object as a question: "Delete grocery list?" The description states the consequence, then "This can't be undone." when true. Don't repeat the title or ask "Are you sure". The confirm button repeats the verb and object ("Delete list"), never "Yes" or "OK".
- Empty-state titles, descriptions and actions follow the `EmptyState` component above and `docs/empty-states-spec.md`. Search boxes inside a combobox say "No {thing} found" with no period.
- Em dashes don't appear between words in UI text; use a period or comma. A lone dash for a missing value is allowed.

Terms, one word per thing:

| Use | Not |
| --- | --- |
| grocery list | groceries list, shopping list |
| meal | slot, entry (in UI copy) |
| People (bulk edit, Rolling meals column); Cooking for (meal and recipe audience) | eaters, Meals for |
| Restore | Unarchive |
| storage (in sentences); Storage (section label) | Storage mid-sentence |
| Fat, Carbs, Protein | Fats, Proteins |
| Reload | Refresh |

`npm run design:check` enforces three of these rules: "(optional)" in text (`ds/copy-optional`), placeholders that start with "Enter" (`ds/copy-placeholder`) and em dashes between words (`ds/copy-em-dash`).

## Do's and Don'ts

- Keep planning and recorded intake distinguishable by headings and controls, not a new palette.
- Keep plan-management and destructive actions on Meal Plan, not Log.
- Preserve existing data, grocery behavior, and old saved links.
- Keep toolbar controls wrapping on mobile and keyboard accessible.
- Grocery category applicability controls Catalog filters and forms only. Supermarket layout editing and grocery sections always include every configured category, including Shopping-item-only aisles.
- Do not add arbitrary pixel values, new fonts, or near-duplicate components.
