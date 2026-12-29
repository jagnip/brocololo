import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export type ThemeGroup = {
  description: string;
  use: string;
  status: "documented" | "unresolved";
  comment?: string;
  declarations: Record<string, string>;
};

export type DesignTheme = {
  blocks: {
    selector: "@theme inline" | ":root" | ".dark";
    groups: ThemeGroup[];
  }[];
};

export type DesignSource = {
  name: string;
  description: string;
  theme: DesignTheme;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Read the JSON subset of YAML, without a second parser or token registry. */
export function parseDesignSource(markdown: string): DesignSource {
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(markdown);
  if (!frontmatter) throw new Error("DESIGN.md must start with JSON frontmatter between --- lines.");

  const source: unknown = JSON.parse(frontmatter[1]);
  if (
    !isRecord(source) || typeof source.name !== "string" ||
    typeof source.description !== "string" || !isRecord(source.theme) ||
    !Array.isArray(source.theme.blocks)
  ) {
    throw new Error("DESIGN.md requires name, description, and theme.blocks.");
  }

  const selectors = ["@theme inline", ":root", ".dark"];
  if (source.theme.blocks.length !== selectors.length) {
    throw new Error("theme.blocks must contain @theme inline, :root, and .dark in that order.");
  }
  for (const [index, block] of source.theme.blocks.entries()) {
    if (!isRecord(block) || block.selector !== selectors[index] || !Array.isArray(block.groups) || !block.groups.length) {
      throw new Error(`Invalid theme block at index ${index}.`);
    }
    const names = new Set<string>();
    for (const group of block.groups) {
      if (
        !isRecord(group) || typeof group.description !== "string" || !group.description.trim() ||
        typeof group.use !== "string" || !group.use.trim() ||
        !["documented", "unresolved"].includes(String(group.status)) ||
        (group.comment !== undefined && (typeof group.comment !== "string" || group.comment.includes("*/"))) ||
        !isRecord(group.declarations) || !Object.keys(group.declarations).length
      ) {
        throw new Error(`Invalid token context in ${block.selector}.`);
      }
      for (const [name, value] of Object.entries(group.declarations)) {
        if (!/^--[a-z][a-z0-9-]*$/.test(name) || names.has(name)) {
          throw new Error(`Invalid or repeated token ${name} in ${block.selector}.`);
        }
        if (typeof value !== "string" || !value.trim() || /[;{}\r\n]|\/\*/.test(value)) {
          throw new Error(`Invalid CSS value for ${name}.`);
        }
        names.add(name);
      }
    }
  }

  // Every nested field is checked above; consumers share this validated source.
  return source as DesignSource;
}

export function renderTheme(source: DesignSource): string {
  return "/* Generated from DESIGN.md by scripts/ds-theme.ts. Do not edit. */\n\n" +
    source.theme.blocks.map((block) => {
      const groups = block.groups.map((group) => {
        const comment = group.comment === undefined ? "" : `  /* ${group.comment} */\n`;
        return comment + Object.entries(group.declarations)
          .map(([name, value]) => `  ${name}: ${value};`)
          .join("\n");
      });
      return `${block.selector} {\n${groups.join("\n\n")}\n}`;
    }).join("\n\n") + "\n";
}

/** Check never writes, including when the output is missing. */
export async function generateTheme(root: string, check = false): Promise<void> {
  const source = parseDesignSource(await readFile(resolve(root, "DESIGN.md"), "utf8"));
  const output = resolve(root, "app/theme.generated.css");
  const expected = renderTheme(source);
  if (!check) {
    await writeFile(output, expected);
    return;
  }

  let actual: string;
  try {
    actual = await readFile(output, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    throw new Error("Generated theme is missing. Run npx tsx scripts/ds-theme.ts.");
  }
  if (actual !== expected) {
    throw new Error("Generated theme is stale. Run npx tsx scripts/ds-theme.ts.");
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.some((arg) => arg !== "--check") || args.length > 1) {
    console.error("Usage: tsx scripts/ds-theme.ts [--check]");
    process.exitCode = 1;
  } else {
    generateTheme(resolve(fileURLToPath(new URL("..", import.meta.url))), args.includes("--check"))
      .catch((error: unknown) => {
        console.error(error instanceof Error ? error.message : String(error));
        process.exitCode = 1;
      });
  }
}
