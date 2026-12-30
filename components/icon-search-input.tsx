"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { FieldGroup } from "@/components/ui/field";
import { SearchField, SearchFieldClear, SearchFieldInput } from "@/components/ui/searchfield";
import { cn } from "@/lib/utils";

type IconSearchInputProps = {
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  "aria-label": string;
  className?: string;
};

/** Controlled search field with a leading icon and clear button, matching the Catalog `SearchInput`. */
export function IconSearchInput({ value, onValueChange, placeholder, "aria-label": ariaLabel, className }: IconSearchInputProps) {
  return (
    <SearchField className={cn(className)} value={value} onChange={onValueChange} aria-label={ariaLabel}>
      <FieldGroup>
        <SearchIcon aria-hidden className="size-4 text-muted-foreground" />
        <SearchFieldInput placeholder={placeholder} />
        <SearchFieldClear>
          <XIcon aria-hidden className="size-4" />
        </SearchFieldClear>
      </FieldGroup>
    </SearchField>
  );
}
