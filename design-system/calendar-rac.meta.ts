import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const calendarRacMeta = {
  component: "Calendar",
  source: "components/ui/calendar-rac.tsx",
  exports: ["Calendar", "RangeCalendar"],
  aliases: ["Calendar", "RangeCalendar", "date grid"],
  status: "documented",
  whenToUse: ["React Aria single/range date grids inside the existing date-picker compositions; preserve unavailable date handling."],
  whenNotToUse: [],
  example: '<RangeCalendar\n            className={matchFieldWidth ? "w-full" : undefined}\n            isDateUnavailable={(date) => occupiedSet.has(date.toString())}\n          />',
  exampleSource: "components/planner/date-range-picker.tsx",
  exampleKind: "usage",
  ...layoutOnly,
} satisfies ComponentMeta;
