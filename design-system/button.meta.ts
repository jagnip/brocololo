import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const buttonMeta = {
  component: "Button",
  source: "components/ui/button.tsx",
  exports: ["Button"],
  aliases: ["Button", "action", "CTA"],
  nonComponentExports: ["buttonVariants"],
  variants: {
    "Button.variant": ["default", "destructive", "outline", "secondary", "ghost", "link"],
    "Button.size": ["default", "sm", "lg", "icon", "icon-sm", "icon-lg"],
    "Button.asChild": ["true", "false"],
  },
  status: "documented",
  whenToUse: ["Actions using existing variants and sizes; Button asChild wrapping Link is approved navigation composition."],
  whenNotToUse: [{ when: "Restyling an action with a new local palette or typography", why: "The primitive owns action styling and interaction states.", instead: "Use variant/size or a layout wrapper; reuse the existing product composition." }],
  example: '<Button asChild {...props}>\n          <Link href={action.href}>{action.label}</Link>\n        </Button>',
  exampleSource: "components/mobile-primary-action-bar.tsx",
  exampleKind: "usage",
  ...layoutOnly,
} satisfies ComponentMeta;
