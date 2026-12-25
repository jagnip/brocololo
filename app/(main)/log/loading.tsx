import { LogPageSkeleton } from "@/components/log/log-page-skeleton";

/** Date-based Log (`/log`): toolbar, nutrition summary, planned meals and day slots. */
export default function LogLoading() {
  return (
    <div className="page-container">
      <LogPageSkeleton />
    </div>
  );
}
