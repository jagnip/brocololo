import { LogPage } from "@/components/log/log-page";

export default async function LogIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ memberId?: string; day?: string; view?: "day" | "summary" }>;
}) {
  const params = await searchParams;
  return (
    <div className="page-container">
      <LogPage {...params} />
    </div>
  );
}
