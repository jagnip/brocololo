"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type ViewTabsOption<T extends string> = { value: T; label: string };

type ViewTabsProps<T extends string> = {
  value: T;
  onValueChange: (value: T) => void;
  options: ReadonlyArray<ViewTabsOption<T>>;
  "aria-label": string;
  /** Exposed as `data-pending` while the next view loads. */
  pending?: boolean;
};

/**
 * Views of one page (Active/Archived, Day/Summary, …) as underlined tabs for the header sub-bar
 * (`TopbarConfig.subNav`). Full width on mobile, content width on desktop; the active underline
 * sits on the header's bottom border.
 */
export function ViewTabs<T extends string>({
  value,
  onValueChange,
  options,
  "aria-label": ariaLabel,
  pending = false,
}: ViewTabsProps<T>) {
  return (
    <Tabs
      value={value}
      onValueChange={(next) => {
        const option = options.find((candidate) => candidate.value === next);
        if (option) onValueChange(option.value);
      }}
      data-pending={pending}
      className="w-full md:w-auto"
    >
      <TabsList variant="line" aria-label={ariaLabel} className="h-11 w-full gap-gutter p-0 md:w-fit">
        {options.map((option) => (
          <TabsTrigger
            key={option.value}
            value={option.value}
            // Views change the URL rather than revealing an in-page panel, so there is no panel to point at.
            aria-controls={undefined}
            className="h-full flex-1 rounded-none px-1 hover:bg-transparent hover:text-foreground data-[state=active]:text-primary data-[state=active]:ring-0 after:bg-primary group-data-[orientation=horizontal]/tabs:after:bottom-[-1px] md:flex-none"
          >
            {option.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
