import { redirect } from "next/navigation";
import { ROUTES } from "@/lib/constants";

export default async function LogPlanPage({
  params,
  searchParams,
}: {
  params: Promise<{ planId: string }>;
  searchParams: Promise<{ memberId?: string; day?: string }>;
}) {
  await params;
  const { memberId, day } = await searchParams;
  const query = new URLSearchParams();
  if (memberId) query.set("memberId", memberId);
  if (day) query.set("day", day);
  redirect(`${ROUTES.log}${query.size ? `?${query}` : ""}`);
}
