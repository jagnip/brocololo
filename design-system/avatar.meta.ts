import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const avatarMeta = {
  component: "Avatar",
  source: "components/ui/avatar.tsx",
  exports: ["Avatar", "AvatarImage", "AvatarFallback", "AvatarBadge", "AvatarGroup", "AvatarGroupCount"],
  aliases: ["Avatar", "AvatarImage", "AvatarFallback", "AvatarBadge", "AvatarGroup", "AvatarGroupCount", "audience"],
  variants: { "Avatar.size": ["default", "sm", "lg"] },
  status: "documented",
  whenToUse: ["Account imagery/fallbacks and existing grouped meal audiences; use household-wide initials and member IDs in the rolling ledger."],
  whenNotToUse: [],
  example: '<AvatarImage src={user.imageUrl} alt="" />',
  exampleSource: "components/sidebar-user-menu.tsx",
  exampleKind: "usage",
  ...layoutOnly,
} satisfies ComponentMeta;
