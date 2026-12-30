"use client"

import { SearchIcon, XIcon } from "lucide-react"
import {
  Button as AriaButton,
  ButtonProps as AriaButtonProps,
  Group as AriaGroup,
  GroupProps as AriaGroupProps,
  Input as AriaInput,
  InputProps as AriaInputProps,
  SearchField as AriaSearchField,
  SearchFieldProps as AriaSearchFieldProps,
  ValidationResult as AriaValidationResult,
  composeRenderProps,
  Text,
} from "react-aria-components"

import { cn } from "@/lib/utils"

import { FieldError, FieldGroup, Label } from "@/components/ui/field"

function SearchField({ className, ...props }: AriaSearchFieldProps) {
  return (
    <AriaSearchField
      className={composeRenderProps(className, (className) =>
        cn("group", className)
      )}
      {...props}
    />
  )
}

function SearchFieldInput({ className, ...props }: AriaInputProps) {
  return (
    <AriaInput
      className={composeRenderProps(className, (className) =>
        cn(
          "min-w-0 flex-1 bg-transparent px-2 py-1.5 text-inherit font-normal text-foreground outline-none placeholder:font-normal placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden",
          className
        )
      )}
      {...props}
    />
  )
}

function SearchFieldGroup({ className, ...props }: AriaGroupProps) {
  return (
    <AriaGroup
      className={composeRenderProps(className, (className) =>
        cn(
          "flex h-9 pointer-coarse:h-11 w-full items-center rounded-md border border-input bg-card px-3 py-2 text-sm pointer-coarse:text-base font-normal text-foreground shadow-xs transition-shadow",
          /* Focus Within */
          "data-[focus-within]:outline-none data-[focus-within]:border-primary data-[focus-within]:ring-[3px] data-[focus-within]:ring-primary/25",
          /* Disabled */
          "data-[disabled]:opacity-50",
          className
        )
      )}
      {...props}
    />
  )
}

function SearchFieldClear({ className, ...props }: AriaButtonProps) {
  return (
    <AriaButton
      className={composeRenderProps(className, (className) =>
        cn(
          "mr-1 rounded-sm opacity-70 ring-offset-background transition-opacity",
          /* Hover */
          "data-[hovered]:opacity-100",
          /* Disabled */
          "data-[disabled]:pointer-events-none",
          /* Empty */
          "group-data-[empty]:invisible",
          className
        )
      )}
      {...props}
    />
  )
}

interface JollySearchFieldProps extends AriaSearchFieldProps {
  label?: string
  description?: string
  errorMessage?: string | ((validation: AriaValidationResult) => string)
}

function JollySearchField({
  label,
  description,
  className,
  errorMessage,
  ...props
}: JollySearchFieldProps) {
  return (
    <SearchField
      className={composeRenderProps(className, (className) =>
        cn("group flex flex-col gap-2", className)
      )}
      {...props}
    >
      <Label>{label}</Label>
      <FieldGroup>
        <SearchIcon aria-hidden className="size-4 text-muted-foreground" />
        <SearchFieldInput placeholder="Search..." />
        <SearchFieldClear>
          <XIcon aria-hidden className="size-4" />
        </SearchFieldClear>
      </FieldGroup>
      {description && (
        <Text className="text-sm text-muted-foreground" slot="description">
          {description}
        </Text>
      )}
      <FieldError>{errorMessage}</FieldError>
    </SearchField>
  )
}

export {
  SearchField,
  SearchFieldGroup,
  SearchFieldInput,
  SearchFieldClear,
  JollySearchField,
}
export type { JollySearchFieldProps }
