"use client";

import { useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import type { LogMealSelectorOption } from "@/lib/log/meal-selector-options";

/** The same search both filters recipes and names a new custom meal. */
export function LogMealPicker({
  label,
  recipeOptions,
  onPickRecipe,
  onNewCustomMeal,
}: {
  label: string;
  recipeOptions: LogMealSelectorOption[];
  onPickRecipe: (option: LogMealSelectorOption) => void;
  onNewCustomMeal: (name: string | null) => void;
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const trimmed = query.trim();
  const recipes = recipeOptions.filter(
    (option) => option.kind === "repository" && option.name.toLocaleLowerCase().includes(trimmed.toLocaleLowerCase()),
  );

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-4 py-4 md:px-6 md:py-6">
      <Command shouldFilter={false} className="h-auto rounded-md border">
        <CommandInput
          ref={inputRef}
          value={query}
          onValueChange={setQuery}
          enterKeyHint="search"
          placeholder="Search recipes or name a meal"
        />
        <CommandList className="max-h-none">
          <CommandGroup>
            <CommandItem value="new-custom-meal" onSelect={() => onNewCustomMeal(trimmed || null)}>
              <Plus />
              {trimmed
                ? `New custom meal "${trimmed}"`
                : `New custom meal (Custom ${label.toLowerCase()})`}
            </CommandItem>
          </CommandGroup>
          <CommandGroup heading="Recipes">
            {recipes.map((option) => (
              <CommandItem key={option.id} value={option.id} onSelect={() => onPickRecipe(option)}>
                <span className="truncate">{option.name}</span>
              </CommandItem>
            ))}
            {recipes.length === 0 ? (
              <p role="status" className="py-6 text-center type-body">No recipe found.</p>
            ) : null}
          </CommandGroup>
        </CommandList>
      </Command>
    </div>
  );
}
