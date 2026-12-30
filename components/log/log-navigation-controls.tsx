"use client";

import { useState } from "react";
import { parseDate, type DateValue } from "@internationalized/date";
import {
  CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
} from "lucide-react";
import { I18nProvider, type RangeValue } from "react-aria-components";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Calendar, RangeCalendar } from "@/components/ui/calendar-rac";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import type { FamilyMemberRow } from "@/lib/db/family-members";
import { householdInitials } from "@/lib/household-initials";
import {
  addLogDays,
  formatLogDayLabel,
  formatLogDayLong,
  formatLogRangeLabel,
  isLogRangeTooLong,
  matchesPersonSearch,
  memberDisplayName,
  shiftLogRange,
  type LogRangeKeys,
} from "@/lib/log/navigation";
import { MAX_LOG_SUMMARY_DAYS, toLogDateKey } from "@/lib/log/week";
import { cn } from "@/lib/utils";

/** The list stops fitting at a glance around here, so search starts earning its place. */
const SEARCH_FROM_PEOPLE = 7;

export type LogNavigationControlsProps = {
  view: "day" | "summary";
  familyMembers: FamilyMemberRow[];
  personId: string;
  onPersonChange: (memberId: string) => void;
  dayKey: string;
  onDayChange: (dateKey: string) => void;
  range: LogRangeKeys;
  onRangeChange: (range: LogRangeKeys) => void;
};

type Person = { id: string; name: string };

function toCalendarDate(dateKey: string) {
  try {
    return parseDate(dateKey);
  } catch {
    return undefined;
  }
}

/**
 * Person and day (or Summary range) navigation for the date-based Log. Below `md` it is a toolbar
 * row (person Select, ‹ date ›); from `md` one Context button opens a panel with the person list
 * beside the calendar. Both render and CSS shows one, so there is no first-load flash.
 */
export function LogNavigationControls({
  view,
  familyMembers,
  personId,
  onPersonChange,
  dayKey,
  onDayChange,
  range,
  onRangeChange,
}: LogNavigationControlsProps) {
  // Date keys are UTC, matching how the server resolves "today" for the Log.
  const [todayKey] = useState(() => toLogDateKey(new Date()));
  const currentYear = Number(todayKey.slice(0, 4));
  const people: Person[] = familyMembers.map((member, index) => ({
    id: member.id,
    name: memberDisplayName(member, index),
  }));
  const person =
    people.find((candidate) => candidate.id === personId) ?? people[0];
  const isToday = dayKey === todayKey;
  const unit = view === "day" ? "day" : "period";

  const step = (direction: -1 | 1) =>
    view === "day"
      ? onDayChange(addLogDays(dayKey, direction))
      : onRangeChange(shiftLogRange(range, direction));

  const pickRange = (next: RangeValue<DateValue> | null) => {
    if (!next) return false;
    const picked = { start: next.start.toString(), end: next.end.toString() };
    if (isLogRangeTooLong(picked)) {
      // The server would quietly fall back to the last seven days; keep the current range instead.
      toast.error(`Choose up to ${MAX_LOG_SUMMARY_DAYS} days`);
      return false;
    }
    onRangeChange(picked);
    return true;
  };

  const calendar = (close: () => void) => (
    <I18nProvider locale="en-GB">
      {view === "day" ? (
        <Calendar
          value={toCalendarDate(dayKey)}
          onChange={(next) => {
            close();
            onDayChange(next.toString());
          }}
        />
      ) : (
        <RangeCalendar
          value={{
            start: toCalendarDate(range.start)!,
            end: toCalendarDate(range.end)!,
          }}
          onChange={(next) => {
            if (pickRange(next)) close();
          }}
        />
      )}
    </I18nProvider>
  );

  const todayInCalendar = (close: () => void) =>
    view === "day" ? (
      <div className="flex justify-end border-t border-border pt-item">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isToday}
          onClick={() => {
            close();
            onDayChange(todayKey);
          }}
        >
          Today
        </Button>
      </div>
    ) : null;

  const rangeLabel = formatLogRangeLabel(range, currentYear);
  const showTodayButton = view === "day" && !isToday;

  return (
    <>
      <ToolbarLayout
        {...{
          view,
          people,
          person,
          unit,
          step,
          showTodayButton,
          calendar,
          todayInCalendar,
        }}
        initialsById={householdInitials(people)}
        dayKey={dayKey}
        isToday={isToday}
        todayKey={todayKey}
        range={range}
        currentYear={currentYear}
        rangeLabel={rangeLabel}
        onPersonChange={onPersonChange}
        onDayChange={onDayChange}
      />
      <ContextLayout
        {...{
          view,
          people,
          person,
          unit,
          step,
          showTodayButton,
          calendar,
          todayInCalendar,
        }}
        initialsById={householdInitials(people)}
        dayKey={dayKey}
        isToday={isToday}
        todayKey={todayKey}
        currentYear={currentYear}
        rangeLabel={rangeLabel}
        onPersonChange={onPersonChange}
        onDayChange={onDayChange}
      />
    </>
  );
}

type LayoutProps = {
  view: "day" | "summary";
  people: Person[];
  person: Person | undefined;
  initialsById: Map<string, string>;
  unit: "day" | "period";
  step: (direction: -1 | 1) => void;
  dayKey: string;
  isToday: boolean;
  todayKey: string;
  currentYear: number;
  rangeLabel: string;
  showTodayButton: boolean;
  calendar: (close: () => void) => React.ReactNode;
  todayInCalendar: (close: () => void) => React.ReactNode;
  onPersonChange: (memberId: string) => void;
  onDayChange: (dateKey: string) => void;
};

function PersonAvatar({
  person,
  initialsById,
}: {
  person: Person;
  initialsById: Map<string, string>;
}) {
  return (
    <Avatar size="sm" aria-hidden>
      <AvatarFallback>{initialsById.get(person.id) ?? "?"}</AvatarFallback>
    </Avatar>
  );
}

function StepButton({
  label,
  direction,
  onStep,
}: {
  label: string;
  direction: -1 | 1;
  onStep: () => void;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label={label}
      onClick={onStep}
    >
      {direction === -1 ? <ChevronLeft /> : <ChevronRight />}
    </Button>
  );
}

/** Below `md`: person Select on the left, ‹ date › on the right (fixed-width, so the arrows never move). */
function ToolbarLayout({
  view,
  people,
  person,
  initialsById,
  unit,
  step,
  dayKey,
  isToday,
  todayKey,
  currentYear,
  rangeLabel,
  showTodayButton,
  calendar,
  todayInCalendar,
  onPersonChange,
  onDayChange,
  range,
}: LayoutProps & { range: LogRangeKeys }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const dayShort = formatLogRangeLabel(
    { start: dayKey, end: dayKey },
    currentYear,
  );
  const dayText = isToday
    ? `Today, ${dayShort}`
    : formatLogDayLabel(dayKey, currentYear);
  const label = view === "day" ? dayText : rangeLabel;
  // Narrowest phones drop what would be cut off: a range loses its years, a day from another
  // year loses its weekday.
  const otherYear = Number(dayKey.slice(0, 4)) !== currentYear;
  const compactLabel =
    view === "day"
      ? otherYear
        ? dayShort
        : dayText
      : formatLogRangeLabel(range, currentYear, true);
  const ariaLabel =
    view === "day"
      ? `Log day: ${formatLogDayLong(dayKey)}. Choose a date`
      : `Summary range: ${rangeLabel}. Choose dates`;

  return (
    <div
      data-layout="toolbar"
      className="flex flex-wrap items-center gap-item md:hidden"
    >
      {people.length > 1 && person ? (
        <Select
          value={person.id}
          onValueChange={onPersonChange}
          allowInlineClear={false}
        >
          <SelectTrigger
            aria-label="Log person"
            className="min-w-28 flex-1 sm:max-w-56 sm:flex-none"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {people.map((candidate) => (
              <SelectItem
                key={candidate.id}
                value={candidate.id}
                title={candidate.name}
              >
                <PersonAvatar person={candidate} initialsById={initialsById} />
                <span className="truncate">{candidate.name}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
      <div
        className={cn(
          "flex items-center gap-tight",
          people.length > 1 && "ml-auto",
        )}
      >
        {showTodayButton ? (
          <Button
            type="button"
            variant="outline"
            className="hidden sm:inline-flex"
            onClick={() => onDayChange(todayKey)}
          >
            Today
          </Button>
        ) : null}
        <StepButton
          label={`Previous ${unit}`}
          direction={-1}
          onStep={() => step(-1)}
        />
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              aria-label={ariaLabel}
              className="w-32 justify-center sm:w-40 sm:justify-between"
            >
              <span className="truncate tabular-nums sm:hidden">
                {compactLabel}
              </span>
              <span className="hidden truncate tabular-nums sm:inline">
                {label}
              </span>
              <CalendarIcon className="hidden text-muted-foreground sm:block" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="center" className="w-auto">
            <div className="flex flex-col gap-item">
              {calendar(close)}
              {todayInCalendar(close)}
            </div>
          </PopoverContent>
        </Popover>
        <StepButton
          label={`Next ${unit}`}
          direction={1}
          onStep={() => step(1)}
        />
      </div>
    </div>
  );
}

/** From `md`: one button states whose log and which day; it opens the person list beside the calendar. */
function ContextLayout({
  view,
  people,
  person,
  initialsById,
  unit,
  step,
  dayKey,
  isToday,
  todayKey,
  currentYear,
  rangeLabel,
  showTodayButton,
  calendar,
  todayInCalendar,
  onPersonChange,
  onDayChange,
}: LayoutProps) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const when =
    view === "day"
      ? isToday
        ? "Today"
        : formatLogDayLabel(dayKey, currentYear)
      : rangeLabel;
  const multiple = people.length > 1 && person != null;
  const ariaLabel = multiple
    ? `${person.name}, ${when}. Change person or date`
    : view === "day"
      ? `Log day: ${formatLogDayLong(dayKey)}. Choose a date`
      : `Summary range: ${rangeLabel}. Choose dates`;
  const coarsePointer = () =>
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches;

  return (
    <div
      data-layout="context"
      className="hidden flex-wrap items-center gap-item md:flex"
    >
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            aria-label={ariaLabel}
            className={cn(
              "shrink-0 justify-start",
              /\b\d{4}\b/.test(when)
                ? view === "summary"
                  ? "w-96"
                  : "w-80"
                : "w-60",
            )}
          >
            {multiple ? (
              <PersonAvatar person={person} initialsById={initialsById} />
            ) : null}
            <span
              className="min-w-0 truncate"
              title={multiple ? person.name : undefined}
            >
              {multiple ? person.name : when}
            </span>
            {multiple ? (
              <>
                <span aria-hidden className="text-muted-foreground">
                  ·
                </span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {when}
                </span>
              </>
            ) : null}
            <ChevronsUpDown className="ml-auto opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          // A phone-sized keyboard would cover the calendar, so touch screens skip the search focus.
          onOpenAutoFocus={(event) => {
            if (coarsePointer()) event.preventDefault();
          }}
          className="w-auto"
        >
          <div className="flex">
            {multiple ? (
              <>
                {/* The calendar column sets the panel height; the list fills it and scrolls. */}
                <div className="relative w-56">
                  {people.length < SEARCH_FROM_PEOPLE ? (
                    <div
                      role="group"
                      aria-label="Person"
                      className="absolute inset-0 overflow-y-auto"
                    >
                      {people.map((candidate) => (
                        <Button
                          key={candidate.id}
                          type="button"
                          variant="ghost"
                          className="w-full justify-start"
                          aria-pressed={candidate.id === person.id}
                          onClick={() => {
                            close();
                            onPersonChange(candidate.id);
                          }}
                        >
                          <PersonAvatar
                            person={candidate}
                            initialsById={initialsById}
                          />
                          <span className="min-w-0 flex-1 truncate text-left">
                            {candidate.name}
                          </span>
                          {candidate.id === person.id ? (
                            <Check className="ml-auto" aria-hidden />
                          ) : null}
                        </Button>
                      ))}
                    </div>
                  ) : (
                    <Command
                      className="absolute inset-0"
                      // cmdk names the search input after the Command label, and the list after its own.
                      label="Search people"
                      loop
                      filter={(_value, search, keywords) =>
                        matchesPersonSearch(keywords?.join(" ") ?? "", search)
                          ? 1
                          : 0
                      }
                    >
                      <CommandInput placeholder="e.g. Nelson" />
                      <CommandList
                        label="People"
                        className="max-h-none min-h-0 flex-1"
                      >
                        <CommandEmpty>No one by that name</CommandEmpty>
                        <CommandGroup heading="Person">
                          {people.map((candidate) => (
                            <CommandItem
                              key={candidate.id}
                              value={candidate.id}
                              keywords={[candidate.name]}
                              title={candidate.name}
                              onSelect={() => {
                                close();
                                onPersonChange(candidate.id);
                              }}
                            >
                              <PersonAvatar
                                person={candidate}
                                initialsById={initialsById}
                              />
                              <span className="min-w-0 flex-1 truncate">
                                {candidate.name}
                              </span>
                              {candidate.id === person.id ? (
                                <>
                                  <Check className="ml-auto" aria-hidden />
                                  <span className="sr-only">, current</span>
                                </>
                              ) : null}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  )}
                </div>
                <Separator orientation="vertical" />
              </>
            ) : null}
            <div className="flex flex-col gap-item">
              {calendar(close)}
              {todayInCalendar(close)}
            </div>
          </div>
        </PopoverContent>
      </Popover>
      <StepButton
        label={`Previous ${unit}`}
        direction={-1}
        onStep={() => step(-1)}
      />
      <StepButton label={`Next ${unit}`} direction={1} onStep={() => step(1)} />
      {/* After the arrows, so appearing never moves them. */}
      {showTodayButton ? (
        <Button
          type="button"
          variant="outline"
          onClick={() => onDayChange(todayKey)}
        >
          Today
        </Button>
      ) : null}
    </div>
  );
}
