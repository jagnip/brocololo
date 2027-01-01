import { createHash } from "node:crypto";
import { mkdtemp, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

import { generateTheme, parseDesignSource, renderTheme } from "./ds-theme";

const root = fileURLToPath(new URL("..", import.meta.url));
const temporaryRoots: string[] = [];
const digest = (value: string) => createHash("sha256").update(value).digest("hex");

async function fixture() {
  const directory = await mkdtemp(join(tmpdir(), "ds-theme-"));
  temporaryRoots.push(directory);
  await mkdir(join(directory, "app"));
  const markdown = await readFile(join(root, "DESIGN.md"), "utf8");
  await writeFile(join(directory, "DESIGN.md"), markdown);
  return directory;
}

afterEach(async () => {
  await Promise.all(temporaryRoots.splice(0).map((directory) => rm(directory, { recursive: true, force: true })));
});

describe("design theme source", () => {
  it("preserves all pre-migration selectors, declaration order, names, and exact values", async () => {
    const source = parseDesignSource(await readFile(join(root, "DESIGN.md"), "utf8"));
    const output = renderTheme(source);
    const blocks = [...output.matchAll(/(@theme inline|:root|\.dark) \{\n([\s\S]*?)\n\}/g)]
      .map((match) => ({
        selector: match[1],
        declarations: [...match[2].matchAll(/  (--[\w-]+): (.*);/g)].map((entry) => [entry[1], entry[2]]),
      }));

    expect(blocks.map((block) => [block.selector, block.declarations.length])).toEqual([
      ["@theme inline", 90], [":root", 116], [".dark", 63],
    ]);
    // Fingerprint captured from the full original globals.css, not another token registry.
    // Updated 2027-01-01 for the approved --icon-* logo palette (5 :root tokens).
    expect(digest(JSON.stringify(blocks))).toBe("a3a77a0161e3fbd1e3ccad75373205303c97e3927399eec7ccc6ae693252e036");
  });

  it("leaves every non-token CSS rule unchanged and imports the generated theme", async () => {
    const css = await readFile(join(root, "app/globals.css"), "utf8");
    expect(css.match(/@import "\.\/theme.generated.css";/g)).toHaveLength(1);
    expect(css).not.toMatch(/(?:@theme inline|:root|\.dark) \{/);
    expect(digest(css.replace('@import "./theme.generated.css";\n', "")))
      .toBe("be02fc75377e738a00e2937a750eb5a3e9dd4a15d80a79d2586cd2b829b2ec0b");
  });

  it("renders deterministically and matches the checked-in generated file", async () => {
    const source = parseDesignSource(await readFile(join(root, "DESIGN.md"), "utf8"));
    expect(renderTheme(source)).toBe(renderTheme(source));
    expect(renderTheme(source)).toBe(await readFile(join(root, "app/theme.generated.css"), "utf8"));
    await expect(generateTheme(root, true)).resolves.toBeUndefined();
  });

  it("uses actual token data rather than summary metadata or a hardcoded registry", async () => {
    const markdown = await readFile(join(root, "DESIGN.md"), "utf8");
    const source = parseDesignSource(markdown.replace('"--spacing-gutter": "1rem"', '"--spacing-gutter": "2rem"'));
    expect(renderTheme(source)).toContain("--spacing-gutter: 2rem;");
    expect(renderTheme(source)).not.toContain("--spacing-gutter: 1rem;");
  });

  it("accepts CRLF frontmatter and ignores prose", async () => {
    const markdown = await readFile(join(root, "DESIGN.md"), "utf8");
    expect(parseDesignSource(markdown.replaceAll("\n", "\r\n"))).toEqual(parseDesignSource(markdown));
    expect(renderTheme(parseDesignSource(markdown + "\nNot CSS: --new-token: 42px;")))
      .toBe(renderTheme(parseDesignSource(markdown)));
  });

  it.each([
    ["missing delimiters", "{}", /frontmatter/],
    ["invalid JSON", "---\n{broken}\n---\n", /JSON|property/i],
    ["missing schema", "---\n{}\n---\n", /theme.blocks/],
  ])("rejects %s", (_label, input, error) => {
    expect(() => parseDesignSource(input)).toThrow(error);
  });

  it("rejects repeated declarations, invalid values, and missing role context", async () => {
    const source = parseDesignSource(await readFile(join(root, "DESIGN.md"), "utf8"));
    const markdown = () => `---\n${JSON.stringify(source)}\n---\n`;
    const block = source.theme.blocks[0];
    const first = block.groups[0];
    block.groups.push({ ...first });
    expect(() => parseDesignSource(markdown())).toThrow(/repeated token/);
    block.groups.pop();
    first.declarations["--color-background"] = "red; color: blue";
    expect(() => parseDesignSource(markdown())).toThrow(/Invalid CSS value/);
    first.declarations["--color-background"] = "var(--background)";
    first.use = "";
    expect(() => parseDesignSource(markdown())).toThrow(/Invalid token context/);
  });

  it("rejects changed mode selectors or ordering", async () => {
    const markdown = await readFile(join(root, "DESIGN.md"), "utf8");
    expect(() => parseDesignSource(markdown.replace('"selector": ".dark"', '"selector": ":root.dark"')))
      .toThrow(/Invalid theme block/);
  });
});

describe("theme generation and read-only checking", () => {
  it("writes deterministic output and check does not rewrite a matching file", async () => {
    const directory = await fixture();
    await generateTheme(directory);
    const output = join(directory, "app/theme.generated.css");
    const before = await stat(output);
    await generateTheme(directory, true);
    expect((await stat(output)).mtimeMs).toBe(before.mtimeMs);
  });

  it("fails for missing output without creating it", async () => {
    const directory = await fixture();
    await expect(generateTheme(directory, true)).rejects.toThrow(/missing/);
    await expect(stat(join(directory, "app/theme.generated.css"))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("fails for stale output without changing it and regenerates on request", async () => {
    const directory = await fixture();
    const output = join(directory, "app/theme.generated.css");
    await writeFile(output, "stale\n");
    await expect(generateTheme(directory, true)).rejects.toThrow(/stale/);
    expect(await readFile(output, "utf8")).toBe("stale\n");
    await generateTheme(directory);
    await expect(generateTheme(directory, true)).resolves.toBeUndefined();
  });

  it("detects source changes and does not overwrite the old output in check mode", async () => {
    const directory = await fixture();
    await generateTheme(directory);
    const output = join(directory, "app/theme.generated.css");
    const before = await readFile(output, "utf8");
    const design = join(directory, "DESIGN.md");
    await writeFile(design, (await readFile(design, "utf8")).replace('"--spacing-gutter": "1rem"', '"--spacing-gutter": "2rem"'));
    await expect(generateTheme(directory, true)).rejects.toThrow(/stale/);
    expect(await readFile(output, "utf8")).toBe(before);
  });
});
