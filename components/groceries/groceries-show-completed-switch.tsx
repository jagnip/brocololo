"use client";

import { Switch } from "@/components/ui/switch";

type GroceriesShowCompletedSwitchProps = {
  checked: boolean;
  count: number;
  onCheckedChange: (checked: boolean) => void;
};

/** Controls whether bought rows remain visible. */
export function GroceriesShowCompletedSwitch({
  checked,
  count,
  onCheckedChange,
}: GroceriesShowCompletedSwitchProps) {
  return (
    <label className="flex shrink-0 items-center gap-2 type-body text-foreground">
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
      Show bought ({count})
    </label>
  );
}
