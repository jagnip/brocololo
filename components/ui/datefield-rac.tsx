"use client";

import { I18nProvider } from "react-aria-components";
import { cn } from "@/lib/utils";
import {
  DateFieldProps,
  DateField as DateFieldRac,
  DateInputProps as DateInputPropsRac,
  DateInput as DateInputRac,
  DateSegmentProps,
  DateSegment as DateSegmentRac,
  DateValue as DateValueRac,
  TimeFieldProps,
  TimeField as TimeFieldRac,
  TimeValue as TimeValueRac,
  composeRenderProps,
} from "react-aria-components";

const DateField = <T extends DateValueRac>({
  className,
  children,
  ...props
}: DateFieldProps<T>) => {
  return (
    <I18nProvider locale="en-GB">
      <DateFieldRac
        className={composeRenderProps(className, (className) => cn("space-y-2", className))}
        {...props}
      >
        {children}
      </DateFieldRac>
    </I18nProvider>
  );
};

const TimeField = <T extends TimeValueRac>({
  className,
  children,
  ...props
}: TimeFieldProps<T>) => {
  return (
    <TimeFieldRac
      className={composeRenderProps(className, (className) => cn("space-y-2", className))}
      {...props}
    >
      {children}
    </TimeFieldRac>
  );
};

const DateSegment = ({ className, ...props }: DateSegmentProps) => {
  return (
    <DateSegmentRac
      className={composeRenderProps(className, (className) =>
        cn(
          "inline rounded p-0.5 text-foreground caret-transparent outline outline-0 data-[disabled]:cursor-not-allowed data-[focused]:bg-accent data-[invalid]:data-[focused]:bg-destructive data-[type=literal]:px-0 data-[focused]:data-[placeholder]:text-foreground data-[focused]:text-foreground data-[invalid]:data-[focused]:data-[placeholder]:text-destructive-foreground data-[invalid]:data-[focused]:text-destructive-foreground data-[invalid]:data-[placeholder]:text-destructive data-[invalid]:text-destructive data-[placeholder]:text-muted-foreground data-[type=literal]:text-muted-foreground data-[disabled]:opacity-50",
          className,
        ),
      )}
      {...props}
    />
  );
};

// bg-card matches Input/Select — white fill instead of rose-tinted bg-background.
const dateInputStyle =
  "relative inline-flex h-9 pointer-coarse:h-11 w-full items-center whitespace-nowrap rounded-md border border-input bg-card px-3 py-2 font-sans text-sm pointer-coarse:text-base font-normal text-foreground shadow-xs transition-shadow data-[focus-within]:border-primary data-[disabled]:opacity-50 data-[focus-within]:outline-none data-[focus-within]:ring-[3px] data-[focus-within]:ring-primary/25";

interface DateInputProps extends DateInputPropsRac {
  className?: string;
  unstyled?: boolean;
}

const DateInput = ({ className, unstyled = false, ...props }: Omit<DateInputProps, "children">) => {
  return (
    <DateInputRac
      className={composeRenderProps(className, (className) =>
        cn(!unstyled && dateInputStyle, className),
      )}
      {...props}
    >
      {(segment) => <DateSegment segment={segment} />}
    </DateInputRac>
  );
};

export { DateField, DateInput, DateSegment, TimeField, dateInputStyle };
export type { DateInputProps };
