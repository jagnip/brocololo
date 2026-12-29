import base from "./eslint.config.mjs";
import { plugin as shadcn } from "@shadcn/lint";

// Run by ds-validate, which applies the text/count baseline and metadata contracts.
// Plugin contracts cannot express source-scoped regular-expression permissions.
const config = [
  ...base,
  {
    files: ["**/*.{js,jsx,ts,tsx}"],
    ignores: ["**/proto/**", "**/*.{test,spec,stories}.{ts,tsx,js,jsx}", "**/__test*/**", "**/tests/**"],
    plugins: { shadcn },
    settings: { shadcn: { note: "See DESIGN.md and the component's .meta.ts for what to use instead." } },
    rules: {
      "shadcn/no-restyle": ["error", { allow: ["layout"] }],
      "shadcn/no-raw-colors": "error",
      "shadcn/no-arbitrary-values": "error",
    },
  },
];

export default config;
