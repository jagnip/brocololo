"use client";

import { parseDate } from "@internationalized/date";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar-rac";
import { FieldTrigger } from "@/components/ui/field-trigger";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { CalendarIcon } from "lucide-react";

type DatePickerProps = {
  value: string;
  onChange: (nextValue: string) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  availableDateKeys?: string[];
};

function DatePicker({
  value,
  onChange,
  disabled = false,
  placeholder = "Pick a date",
  className,
  availableDateKeys,
}: DatePickerProps) {
  const calendarValue = toCalendarDateOrNull(value);
  const availableDateKeySet = availableDateKeys
    ? new Set(availableDateKeys)
    : null;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <FieldTrigger
          disabled={disabled}
          placeholder={!calendarValue}
          icon={<CalendarIcon />}
          className={className}
        >
          <span className="min-w-0 truncate">
            {calendarValue ? format(isoDateToLocalDate(value), "d MMM yyyy") : placeholder}
          </span>
        </FieldTrigger>
      </PopoverTrigger>
      {/* shadcn-style popover + calendar composition for single-date picking. */}
      <PopoverContent className="w-auto p-2" align="start">
        <Calendar
          value={calendarValue ?? undefined}
          // When provided, allow choosing only dates explicitly listed by caller.
          isDateUnavailable={
            availableDateKeySet
              ? (date) => !availableDateKeySet.has(date.toString())
              : undefined
          }
          onChange={(nextValue) => {
            onChange(nextValue.toString());
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

function toCalendarDateOrNull(value: string) {
  if (!value) {
    return null;
  }
  try {
    return parseDate(value);
  } catch {
    return null;
  }
}

function isoDateToLocalDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export { DatePicker };
