"use client";

import { parseDate } from "@internationalized/date";
import { CalendarIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar-rac";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatDayLabel } from "@/lib/planner/helpers";

type LogDayDatePickerProps = {
  value: string;
  onChange: (dateKey: string) => void;
};

/**
 * Log toolbar day picker. Composes Popover + Calendar like `DatePicker`, but the
 * trigger matches a populated Select field and shows the day without the year.
 */
export function LogDayDatePicker({ value, onChange }: LogDayDatePickerProps) {
  const [open, setOpen] = useState(false);
  const calendarValue = toCalendarDateOrNull(value);
  const label = calendarValue
    ? formatDayLabel(new Date(calendarValue.year, calendarValue.month - 1, calendarValue.day))
    : "Select a day";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label={`Log day: ${label}`}
          // Override outline surface with SelectTrigger's populated-field tokens.
          className="border-input bg-card text-foreground hover:border-input hover:bg-card dark:bg-input/30 dark:hover:bg-input/50 w-full min-w-0 justify-between px-3 text-left font-normal"
        >
          <span className="truncate">{label}</span>
          <CalendarIcon data-icon="inline-end" className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2" align="start">
        <Calendar
          value={calendarValue ?? undefined}
          onChange={(nextValue) => {
            // Picking a day closes the picker and navigates the Log to that day.
            setOpen(false);
            onChange(nextValue.toString());
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

function toCalendarDateOrNull(value: string) {
  try {
    return value ? parseDate(value) : null;
  } catch {
    return null;
  }
}
