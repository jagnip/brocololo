import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const inputVariants = cva(
  "text-foreground font-normal file:text-foreground placeholder:font-normal placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground border-input w-full min-w-0 rounded-md border bg-card px-3 py-1 text-left text-sm pointer-coarse:text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus:border-primary focus:ring-primary/25 focus:ring-[3px] aria-invalid:border-destructive",
  {
    variants: {
      size: {
        default: "h-9 pointer-coarse:h-11",
        sm: "h-8 pointer-coarse:h-11",
      },
    },
    defaultVariants: {
      size: "default",
    },
  },
);

type InputProps = Omit<React.ComponentProps<"input">, "size"> &
  VariantProps<typeof inputVariants> & {
    // Keep access to native <input size={number}> without conflicting with our variant prop.
    htmlSize?: number;
  };

function Input({ className, type, size, htmlSize, ...props }: InputProps) {
  return (
    <input
      type={type}
      size={htmlSize}
      data-slot="input"
      data-field-role={size === "sm" ? "inline" : "entry"}
      className={cn(inputVariants({ size }), className)}
      {...props}
    />
  );
}

export { Input, inputVariants };
