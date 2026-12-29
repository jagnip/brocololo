"use client";

import { LogPersonSelectFromUrl } from "@/components/log/log-person-select";
import { WeekPicker, type DateRangeValue } from "@/components/planner/date-range-picker";
import { LogDayDatePicker } from "@/components/log/log-day-date-picker";
import { LogWeekStrip } from "@/components/log/log-week-strip";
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
  useCalendarPicker?: boolean;
  /** Summary view: replaces the day picker with a date range picker. */
  summaryRange?: DateRangeValue;
  onSelectRange?: (range: DateRangeValue) => void;
};

/** Households up to this size get a one-tap segmented person switcher on the date-based Log. */
const SEGMENTED_PERSON_LIMIT = 4;

/** Day + person selectors shared by log header and meal-plan Track toolbar row. */
export function LogDayPersonToolbarControls({
  days,
  selectedDayKey,
  onSelectDay,
  familyMembers,
  showDaySelector = true,
  useCalendarPicker = false,
  summaryRange,
  onSelectRange,
}: LogDayPersonToolbarControlsProps) {
  // Date-based Log, Day view: person on top, then the week strip (replaces the lone day picker).
  if (useCalendarPicker && showDaySelector && !(summaryRange && onSelectRange)) {
    return (
      <div className="flex w-full min-w-0 flex-col gap-item">
        {familyMembers.length > 1 ? (
          <LogPersonSelectFromUrl
            familyMembers={familyMembers}
            variant={familyMembers.length <= SEGMENTED_PERSON_LIMIT ? "segmented" : "select"}
          />
        ) : null}
        <LogWeekStrip days={days} selectedDayKey={selectedDayKey} onSelectDay={onSelectDay} />
      </div>
    );
  }

  return (
    <>
      {summaryRange && onSelectRange ? (
        <div className="min-w-0 w-64 sm:w-72">
          <WeekPicker
            compact
            dismissOnOutsideClick
            matchFieldWidth
            value={summaryRange}
            onChange={onSelectRange}
          />
        </div>
      ) : showDaySelector ? (
        <div className="min-w-0 w-40 sm:w-48">
          {useCalendarPicker ? (
            <LogDayDatePicker value={selectedDayKey} onChange={onSelectDay} />
          ) : (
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
          )}
        </div>
      ) : null}
      {familyMembers.length > 1 ? (
        <LogPersonSelectFromUrl
          familyMembers={familyMembers}
          variant={
            useCalendarPicker && familyMembers.length <= SEGMENTED_PERSON_LIMIT ? "segmented" : "select"
          }
        />
      ) : null}
    </>
  );
}
