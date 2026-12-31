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
    <label className="shrink-0 flex cursor-pointer items-center gap-item type-body text-foreground select-none pointer-coarse:min-h-11">
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
      Show bought ({count})
    </label>
  );
}
