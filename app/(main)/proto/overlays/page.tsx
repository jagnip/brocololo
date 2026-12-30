// PROTOTYPE — /proto/overlays. Dev-only; delete the whole app/(main)/proto folder after deciding.
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { OverlaysAudit } from "./overlays-audit";

export default function OverlaysAuditPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <Suspense fallback={null}>
      <OverlaysAudit />
    </Suspense>
  );
}
