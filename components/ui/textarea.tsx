import * as React from "react";

import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      data-field-role="entry"
      className={cn(
        "border-input text-foreground font-normal placeholder:font-normal placeholder:text-muted-foreground focus:border-primary focus:ring-primary/25 aria-invalid:border-destructive bg-card flex field-sizing-content min-h-9 pointer-coarse:min-h-11 w-full rounded-md border px-3 py-2 text-sm pointer-coarse:text-base shadow-xs transition-[color,box-shadow] outline-none focus:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

export { Textarea };
