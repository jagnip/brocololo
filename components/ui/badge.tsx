import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center justify-center rounded-full border px-2 py-0.5 text-xs font-semibold w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1 [&>svg]:pointer-events-none focus-visible:border-primary focus-visible:ring-primary/25 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive transition-[color,box-shadow] overflow-hidden",
  {
    variants: {
      variant: {
        // Rose chip — accent tokens (former secondary badge look).
        default:
          "border-border bg-accent text-accent-foreground [a&]:hover:bg-border [a&]:hover:text-accent-foreground",
        // Neutral grey chip — design-system secondary tokens.
        secondary:
          "border-transparent bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/80",
        destructive:
          "border-transparent bg-destructive text-primary-foreground [a&]:hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60",
        // Neutral grey border — distinct from rose structural borders.
        outline:
          "border-secondary-foreground/20 bg-card text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground dark:border-secondary-foreground/28",
        produce:
          "border-transparent bg-category-produce text-category-produce-foreground",
        dairy:
          "border-transparent bg-category-dairy text-category-dairy-foreground",
        dinner:
          "border-transparent bg-category-dinner text-category-dinner-foreground",
        lunch:
          "border-transparent bg-category-lunch text-category-lunch-foreground",
        poultry:
          "border-transparent bg-category-protein-poultry text-category-protein-poultry-foreground",
        fish:
          "border-transparent bg-category-protein-fish text-category-protein-fish-foreground",
        "red-meat":
          "border-transparent bg-category-protein-red-meat text-category-protein-red-meat-foreground",
        vegetarian:
          "border-transparent bg-category-protein-vegetarian text-category-protein-vegetarian-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "span";

  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
