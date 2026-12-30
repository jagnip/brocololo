// PROTOTYPE — /proto/fields. Dev-only; delete the whole app/(main)/proto folder after deciding.
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { FieldsAudit } from "./fields-audit";

export default function FieldsAuditPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <Suspense fallback={null}>
      <FieldsAudit />
    </Suspense>
  );
}
