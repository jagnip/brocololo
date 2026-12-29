"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogDayDatePicker } from "@/components/log/log-day-date-picker";
import type { LogDayData } from "@/lib/log/view-model";
import { parseLogDateKey, toLogDateKey } from "@/lib/log/week";
import { formatDayLabel } from "@/lib/planner/helpers";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

type LogWeekStripProps = {
  /** The selected day's Monday–Sunday week. */
  days: LogDayData[];
  selectedDayKey: string;
  onSelectDay: (dateKey: string) => void;
};

/**
 * Day navigation for the date-based Log: one tap per day in the current week, previous/next week,
 * Today, and the calendar for longer jumps. Days with recorded intake carry a dot.
 */
export function LogWeekStrip({ days, selectedDayKey, onSelectDay }: LogWeekStripProps) {
  // Date keys are UTC, matching how the server resolves "today" for the Log.
  const [todayKey] = useState(() => toLogDateKey(new Date()));

  const shiftWeek = (direction: -1 | 1) => {
    const date = parseLogDateKey(selectedDayKey);
    if (!date) return;
    date.setUTCDate(date.getUTCDate() + direction * 7);
    onSelectDay(toLogDateKey(date));
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-tight md:max-w-xl" data-testid="log-week-strip">
      <div className="flex min-w-0 items-center gap-tight">
        <div className="min-w-0 w-48">
          <LogDayDatePicker value={selectedDayKey} onChange={onSelectDay} />
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-tight">
          {selectedDayKey !== todayKey ? (
            <Button type="button" variant="outline" onClick={() => onSelectDay(todayKey)}>
              Today
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Previous week"
            onClick={() => shiftWeek(-1)}
          >
            <ChevronLeft />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Next week"
            onClick={() => shiftWeek(1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>

      <ol className="grid grid-cols-7 gap-1" aria-label="Days this week">
        {days.map((day) => {
          const isSelected = day.dateKey === selectedDayKey;
          const isToday = day.dateKey === todayKey;
          const isLogged = hasLoggedIntake(day);
          return (
            <li key={day.dateKey} className="min-w-0">
              <button
                type="button"
                onClick={() => onSelectDay(day.dateKey)}
                aria-current={isSelected ? "date" : undefined}
                aria-label={`${formatDayLabel(day.date)}${isToday ? ", today" : ""}${isLogged ? ", logged" : ""}`}
                data-selected={isSelected}
                data-today={isToday}
                className={cn(
                  "flex min-h-14 w-full touch-manipulation select-none flex-col items-center justify-center gap-0.5 rounded-md outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  isSelected
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground hover:bg-muted active:bg-muted",
                )}
              >
                <span
                  className={cn(
                    "type-caption",
                    isSelected ? "text-primary-foreground" : isToday ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  {WEEKDAYS[(day.date.getUTCDay() + 6) % 7]}
                </span>
                <span className={cn("type-body font-semibold tabular-nums", !isSelected && isToday && "text-primary")}>
                  {day.date.getUTCDate()}
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "size-1.5 rounded-full",
                    isLogged ? (isSelected ? "bg-primary-foreground" : "bg-primary") : "bg-transparent",
                  )}
                />
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function hasLoggedIntake(day: LogDayData) {
  return (
    day.slots.some((slot) => slot.recipes.some((recipe) => recipe.cardKind !== "removed")) ||
    (day.presetConsumptions?.length ?? 0) > 0
  );
}
