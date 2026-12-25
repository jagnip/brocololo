import { redirect } from "next/navigation";

export default async function IngredientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const params = new URLSearchParams(await searchParams);
  redirect(`/catalog${params.size ? `?${params.toString()}` : ""}`);
}
