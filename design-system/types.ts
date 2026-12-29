export type PolicyStatus = "documented" | "unresolved";

export type StyleContract = {
  allowedClasses: string[];
  allowedStyles: string[];
};

export type ComponentMeta = StyleContract & {
  component: string;
  source: string;
  /** Public JSX exports only. Resolve by source + exported name, not by local identifier. */
  exports: string[];
  /** Discovery names, not additional JavaScript exports. */
  aliases: string[];
  nonComponentExports?: string[];
  defaultExport?: string;
  /** Keys are ExportName.propName; values are the existing public API values. */
  variants?: Record<string, string[]>;
  status: PolicyStatus;
  unresolved?: string[];
  whenToUse: string[];
  whenNotToUse: { when: string; why: string; instead: string }[];
  limits?: {
    maxLabelChars?: number;
    maxPerView?: { prop: string; value: string; max: number };
  };
  /** Verbatim source excerpt, evaluated in its source context, not a standalone demo. */
  example: string;
  exampleSource: string;
  exampleKind: "usage" | "implementation";
  /** Exact per-export contracts replace the module default. */
  contracts?: Record<string, StyleContract>;
  /** Additive permissions only at the named source and exports. */
  exceptions?: (StyleContract & {
    source: string;
    exports: string[];
    reason: string;
  })[];
};
