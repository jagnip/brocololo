import { redirect } from "next/navigation";
import { ROUTES } from "@/lib/constants";

export default async function LogCurrentPage({
  searchParams,
}: {
  searchParams: Promise<{ memberId?: string; day?: string; view?: string }>;
}) {
  const { memberId, day, view } = await searchParams;
  const params = new URLSearchParams();
  if (day) params.set("day", day);
  if (memberId) {
    params.set("memberId", memberId);
  }
  if (view) params.set("view", view);
  redirect(`${ROUTES.log}${params.size ? `?${params}` : ""}`);
}
