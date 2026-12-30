// PROTOTYPE — /proto/list-filters. Dev-only; delete the whole app/(main)/proto folder after deciding.
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ListFiltersHarness } from "./harness";

export default function ListFiltersProtoPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <Suspense fallback={null}>
      <ListFiltersHarness />
    </Suspense>
  );
}
