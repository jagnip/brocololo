"use client";

import { LogPersonSelectFromUrl } from "@/components/log/log-person-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { LogDayData } from "@/lib/log/view-model";
import { formatDayLabel } from "@/lib/planner/helpers";
import type { FamilyMemberRow } from "@/lib/db/family-members";

type LogDayPersonToolbarControlsProps = {
  days: LogDayData[];
  selectedDayKey: string;
  onSelectDay: (dateKey: string) => void;
  familyMembers: FamilyMemberRow[];
  showDaySelector?: boolean;
};

/**
 * Day + person selectors for plan-owned logs and the meal-plan Track toolbar row. The date-based
 * Log uses `LogNavigationControls` instead.
 */
export function LogDayPersonToolbarControls({
  days,
  selectedDayKey,
  onSelectDay,
  familyMembers,
  showDaySelector = true,
}: LogDayPersonToolbarControlsProps) {
  return (
    <>
      {showDaySelector ? (
        <div className="min-w-0 w-40 sm:w-48">
          <Select
            value={selectedDayKey}
            onValueChange={onSelectDay}
            allowInlineClear={false}
          >
            <SelectTrigger aria-label="Log day" className="w-full min-w-0">
              <SelectValue placeholder="Select a day" />
            </SelectTrigger>
            <SelectContent>
              {days.map((day) => (
                <SelectItem key={day.dateKey} value={day.dateKey}>
                  {formatDayLabel(day.date)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}
      {familyMembers.length > 1 ? (
        <LogPersonSelectFromUrl familyMembers={familyMembers} variant="select" />
      ) : null}
    </>
  );
}
