"use client"

import { cva, type VariantProps } from "class-variance-authority"
import {
  FieldError as AriaFieldError,
  FieldErrorProps as AriaFieldErrorProps,
  Group as AriaGroup,
  GroupProps as AriaGroupProps,
  Label as AriaLabel,
  LabelProps as AriaLabelProps,
  Text as AriaText,
  TextProps as AriaTextProps,
  composeRenderProps,
} from "react-aria-components"

import { cn } from "@/lib/utils"

const labelVariants = cva([
  "type-overline text-muted-foreground",
  /* Disabled */
  "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-70",
  /* Invalid */
  "group-data-[invalid]:text-destructive",
])

const Label = ({ className, ...props }: AriaLabelProps) => (
  <AriaLabel className={cn(labelVariants(), className)} {...props} />
)

function FormDescription({ className, ...props }: AriaTextProps) {
  return (
    <AriaText
      className={cn("type-caption text-muted-foreground", className)}
      {...props}
      slot="description"
    />
  )
}

function FieldError({ className, ...props }: AriaFieldErrorProps) {
  return (
    <AriaFieldError
      className={cn("text-sm font-medium text-destructive", className)}
      {...props}
    />
  )
}

// Shared Entry field shell: surface, focus recipe, invalid and disabled states.
const fieldGroupShell = [
  "relative flex w-full items-center border border-input bg-card text-sm pointer-coarse:text-base font-normal text-foreground shadow-xs transition-shadow",
  /* Focus Within */
  "data-[focus-within]:outline-none data-[focus-within]:border-primary data-[focus-within]:ring-[3px] data-[focus-within]:ring-primary/25",
  /* Invalid (pass isInvalid) */
  "data-[invalid]:border-destructive",
  /* Disabled */
  "data-[disabled]:opacity-50",
]

const fieldGroupVariants = cva("", {
  variants: {
    variant: {
      default: [...fieldGroupShell, "h-9 pointer-coarse:h-11 rounded-md px-3 py-2"],
      /* Single-field hero form with the submit Button inside the shell (landing page). */
      hero: [...fieldGroupShell, "h-12 pointer-coarse:h-14 rounded-lg pl-4 pr-1.5"],
      ghost: "",
    },
  },
  defaultVariants: {
    variant: "default",
  },
})

interface GroupProps
  extends AriaGroupProps,
    VariantProps<typeof fieldGroupVariants> {}

function FieldGroup({ className, variant, ...props }: GroupProps) {
  return (
    <AriaGroup
      className={composeRenderProps(className, (className) =>
        cn(fieldGroupVariants({ variant }), className)
      )}
      {...props}
    />
  )
}

export {
  Label,
  labelVariants,
  FieldGroup,
  fieldGroupVariants,
  FieldError,
  FormDescription,
}
