import { SearchIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type IconSearchInputProps = Omit<ComponentProps<typeof Input>, "type">;

/** Controlled search field with a leading search icon, matching the Catalog `SearchInput`. */
export function IconSearchInput({ className, ...props }: IconSearchInputProps) {
  return (
    <div className={cn("relative", className)}>
      <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input type="text" className="pl-9" {...props} />
    </div>
  );
}
