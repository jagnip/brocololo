"use client";

import { useEffect, useOptimistic, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useTopbar } from "@/components/context/topbar-context";
import type { FamilyMemberRow } from "@/lib/db/family-members";

type LogPersonSelectProps = {
  value: string;
  familyMembers: FamilyMemberRow[];
  /** `segmented`: every person visible, one tap to switch (small households only). */
  variant?: "select" | "segmented";
};

/**
 * Reads `?memberId=` from the URL so the control works in the app top bar.
 * Falls back to the self member when the param is absent.
 */
export function LogPersonSelectFromUrl({
  familyMembers,
  variant,
}: {
  familyMembers: FamilyMemberRow[];
  variant?: LogPersonSelectProps["variant"];
}) {
  const searchParams = useSearchParams();
  const raw = searchParams.get("memberId");
  const fallback =
    familyMembers.find((member) => member.isSelf)?.id ?? familyMembers[0]?.id ?? "";
  const value = familyMembers.some((member) => member.id === raw)
    ? raw!
    : fallback;
  return <LogPersonSelect value={value} familyMembers={familyMembers} variant={variant} />;
}

export function LogPersonSelect({ value, familyMembers, variant = "select" }: LogPersonSelectProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [optimisticMemberId, setOptimisticMemberId] = useOptimistic(value);
  const { setLogFilterPending } = useTopbar();

  useEffect(() => {
    // Share person-selector transition state with log page body pulse feedback.
    setLogFilterPending("log-person-select", isPending);
    return () => setLogFilterPending("log-person-select", false);
  }, [isPending, setLogFilterPending]);

  const handleValueChange = (nextValue: string) => {
    if (nextValue === optimisticMemberId) return;
    setOptimisticMemberId(nextValue);
    const params = new URLSearchParams(searchParams.toString());
    params.set("memberId", nextValue);
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const memberLabel = (member: FamilyMemberRow, index: number) =>
    member.name.trim() || (member.isSelf ? "You" : `Family member ${index}`);

  if (variant === "segmented") {
    return (
      <SegmentedControl
        aria-label="Log person"
        value={optimisticMemberId}
        onChange={handleValueChange}
        options={familyMembers.map((member, index) => ({
          value: member.id,
          label: <span className="block truncate">{memberLabel(member, index)}</span>,
        }))}
        className="w-full min-w-0 md:w-auto"
      />
    );
  }

  return (
    <Select
      value={optimisticMemberId}
      onValueChange={handleValueChange}
      allowInlineClear={false}
    >
      {/* Narrow trigger on small screens; top bar also has log switcher + actions. */}
      <SelectTrigger aria-label="Log person" className="w-32 shrink-0 sm:w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {familyMembers.map((member, index) => (
          <SelectItem key={member.id} value={member.id}>
            {memberLabel(member, index)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
