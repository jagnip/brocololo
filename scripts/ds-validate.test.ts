import { mkdtemp, mkdir, writeFile, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { ESLint } from "eslint";
import { componentMetadata } from "../design-system";
import { parseDesignSource, generateTheme } from "./ds-theme";
import { inspectSource, isUI, keyOf, reconcile, validate, verifyMetadata, unknownTokenClasses, type Finding } from "./ds-validate";

const root = fileURLToPath(new URL("..", import.meta.url));
const design = parseDesignSource(await readFile(resolve(root, "DESIGN.md"), "utf8"));
const inspect = (text: string, file = "app/design-probe.tsx") => inspectSource(file, text, design).findings;
const finding: Finding = { file: "app/a.tsx", rule: "ds/no-restyle", text: "p-4", line: 1, start: 0, end: 3, message: "owned" };

describe("design baseline", () => {
  it("keys by text, not lines, and rejects a duplicate count", () => {
    const baseline = { [keyOf(finding)]: 1 };
    expect(reconcile([{ ...finding, line: 900 }], baseline).errors).toEqual([]);
    expect(reconcile([finding, finding], baseline).errors).toHaveLength(1);
    expect(reconcile([{ ...finding, text: "p-8" }], baseline).errors).toHaveLength(1);
  });
  it("prunes locally, rejects stale counts in read-only CI, and scopes hooks", () => {
    const other = { ...finding, file: "app/b.tsx" };
    const baseline = { [keyOf(finding)]: 2, [keyOf(other)]: 1 };
    expect(reconcile([finding], baseline, false, finding.file).next).toEqual({ [keyOf(finding)]: 1, [keyOf(other)]: 1 });
    expect(reconcile([finding], baseline, true).errors).toHaveLength(2);
    expect(baseline[keyOf(finding)]).toBe(2);
    expect(reconcile([], baseline).next).toEqual({});
  });
});

describe("static contracts", () => {
  it("checks named token utilities against Tailwind rather than a guessed scale", async () => {
    const invalid = await unknownTokenClasses("@theme { --color-primary: red; --text-sm: 1rem; } @tailwind utilities;", ["bg-primary", "text-sm", "bg-missing", "[&>svg]:size-4"]);
    expect([...invalid]).toEqual(["bg-missing"]);
  });
  it("verifies all real source/export identities", () => verifyMetadata(root));
  it("rejects missing export identities and does not confuse discovery aliases with JS exports", () => {
    const button = componentMetadata.find(m => m.component === "Button")!;
    expect(() => verifyMetadata(root, [{ ...button, exports: ["NotAnExport"] }])).toThrow("missing/non-value export");
    expect(inspect(`import { Button } from 'another-library'; const x = <Button className="p-4"/>;`)).toEqual([]);
    expect(inspect(`import { CTA } from '@/components/ui/button'; const x = <CTA className="p-4"/>;`)).toEqual([]);
  });
  it("resolves finite static class strings without guessing runtime fragments", () => {
    const code = "import { Button } from '@/components/ui/button'; const spacing = active ? 'p-4' : 'm-4'; const View = <Button className={'w-full ' + spacing}/>;";
    expect(inspect(code).map(f => f.text)).toEqual(["p-4"]);
    expect(inspect("import { Button } from '@/components/ui/button'; const View = <Button className={`bg-${runtime}`}/>;")).toEqual([]);
  });
  it("resolves imported symbol aliases, namespace imports and local helpers", () => {
    const result = inspect(`import { Button as Action } from '@/components/ui/button';
      const classes = cn('w-full', active && 'p-4');
      const styles = { color: 'var(--primary)', margin: 0 };
      export const View = () => <Action className={classes} style={styles} />;`);
    expect(result.map(f => [f.rule, f.text])).toEqual([["ds/no-restyle", "p-4"], ["ds/style-contract", "color"]]);
    expect(inspect(`import * as UI from '@/components/ui/button'; const View = <UI.Button className="p-4" />;`)[0].text).toBe("p-4");
  });
  it("checks default imports only when metadata declares the default identity", () => {
    const meta = { ...componentMetadata.find(m => m.component === "Button")!, defaultExport: "Button" };
    expect(inspectSource("app/a.tsx", `import Action from '@/components/ui/button'; const x = <Action className="p-4"/>`, design, [meta]).findings[0].text).toBe("p-4");
  });
  it("preserves approved composition and source-scoped appearance exceptions", () => {
    const code = `import { Card, CardTitle } from '@/components/ui/card'; const x = <><Card className="p-4 rounded-md shadow-none hover:bg-muted/40"/><CardTitle className="p-4"/></>`;
    expect(inspect(code, "components/recipes/recipe-page/people-section.tsx").map(f => f.text)).toEqual(["p-4"]);
    expect(inspect(code).map(f => f.text)).toContain("rounded-md");
  });
  it("checks themed styles for ownership, not as raw colors", () => {
    const result = inspect(`import { Button } from '@/components/ui/button'; const x = <Button style={{ backgroundColor: 'var(--primary)' }} />;`);
    expect(result.map(f => f.rule)).toEqual(["ds/style-contract"]);
    expect(inspect(`const View = <div style={{color: 'oklch(from var(--primary) l c h)'}}/>;`)).toEqual([]);
  });
  it("reports unknown variables and Tailwind variable shorthand without banning selectors", () => {
    expect(inspect(`const x = <div className="[&>svg]:size-4 bg-(--missing)" style={{color:'var(--primary)'}}/>;`).map(f => f.text)).toEqual(["--missing"]);
  });
  it("uses explicit DESIGN deprecations and ignores commented-out token references", () => {
    const source = { ...design, deprecatedTokens: { "--primary": "--foreground" } };
    expect(inspectSource("app/a.tsx", `// var(--not-a-token)\nconst color = 'var(--primary)';`, source).findings.map(f => f.rule)).toEqual(["ds/deprecated-token"]);
  });
  it("flags a hand-built dashed empty block and names EmptyState as the fix", () => {
    const dashed = `const x = <div className="rounded-xl border border-dashed border-border px-empty-x py-empty-y" />;`;
    const [found] = inspect(dashed);
    expect(found.rule).toBe("ds/empty-state");
    expect(found.message).toContain("EmptyState");
    expect(inspect(`const x = <div className={cn("border-dashed", open && "py-empty-section-y")} />;`).map(f => f.rule)).toEqual(["ds/empty-state"]);
  });
  it("leaves dashed borders and empty padding alone when they are not combined, and exempts EmptyState itself", () => {
    expect(inspect(`const x = <div className="border-dashed p-nest" />;`)).toEqual([]);
    expect(inspect(`const x = <div className="py-empty-y" />;`)).toEqual([]);
    expect(inspectSource("components/empty-state.tsx", `const x = <div className="border-dashed py-empty-y" />;`, design).findings).toEqual([]);
  });
  it("reads the empty padding tokens from DESIGN.md, not a private list", () => {
    const renamed = { ...design, theme: { ...design.theme, blocks: [{ ...design.theme.blocks[0], groups: [{ ...design.theme.blocks[0].groups[0], declarations: { "--spacing-empty-gap-y": "1rem" } }] }] } };
    expect(inspectSource("app/a.tsx", `const x = <div className="border-dashed py-empty-gap-y" />;`, renamed).findings.map(f => f.rule)).toEqual(["ds/empty-state"]);
  });
  it("rejects type-h1 and names the replacements", () => {
    const [found] = inspect(`const x = <h1 className="type-h1 max-w-2xl" />;`);
    expect(found.rule).toBe("ds/no-type-h1");
    expect(found.message).toMatch(/type-h2.*type-title/);
    expect(inspect(`const x = <h1 className="type-h2" />;`)).toEqual([]);
  });
  it("catches raw colors in CSS and helper strings", () => {
    expect(inspectSource("app/a.css", ".x { color: #123456; }", design).findings[0].rule).toBe("shadcn/no-raw-colors");
    expect(inspect(`const color = () => 'oklch(0.4 0.2 30)';`).map(f => f.rule)).toEqual(["shadcn/no-raw-colors"]);
  });
});

describe("copy rules", () => {
  const rules = (text: string) => inspect(text).map(f => f.rule);
  it("flags (optional) in text and names the prop to use", () => {
    const [finding] = inspect(`const x = <p>Brand (optional)</p>;`);
    expect(finding.rule).toBe("ds/copy-optional");
    expect(finding.message).toContain("optional prop");
    expect(rules(`const label = "Plural (Optional)";`)).toEqual(["ds/copy-optional"]);
  });
  it("flags placeholders that start with Enter, in both attribute forms", () => {
    expect(rules(`const x = <input placeholder="Enter calories" />;`)).toEqual(["ds/copy-placeholder"]);
    expect(rules(`const x = <input placeholder={"Enter name"} />;`)).toEqual(["ds/copy-placeholder"]);
    expect(rules(`const x = <input placeholder="e.g. Lidl, Tesco" />;`)).toEqual([]);
  });
  it("flags em dashes between words but allows a lone missing-value dash", () => {
    expect(rules(`const x = <p>Plan meals — then shop</p>;`)).toEqual(["ds/copy-em-dash"]);
    expect(rules("const t = `${a} done — next ${b}`;")).toEqual(["ds/copy-em-dash"]);
    expect(rules(`const x = <span aria-hidden>—</span>;`)).toEqual([]);
    expect(rules("const t = `${a} — ${b}`;")).toEqual([]);
    expect(rules(`// comment — with a dash\nconst y = 1;`)).toEqual([]);
  });
  it("skips generated clients", () => {
    expect(inspectSource("src/generated/x.ts", `const s = "a — b (optional)";`, design).findings).toEqual([]);
  });
});

describe("execution boundaries", () => {
  it("returns CLI hook status 0 for excluded edits and 2 on failures", () => {
    const cli = createRequire(import.meta.url).resolve("tsx/cli");
    const script = resolve(root, "scripts/ds-validate.ts");
    const run = (file: string) => spawnSync(process.execPath, [cli, script, "--hook"], {
      cwd: tmpdir(),
      input: JSON.stringify({ tool_input: { file_path: resolve(root, file) } }),
      encoding: "utf8",
    });
    expect(run("DESIGN.md").status).toBe(0);
    expect(run("app/__missing_design_probe__.tsx").status).toBe(2);
  });
  it("runs baseline, read-only CI and scoped hooks end-to-end with deduplicated offenses", async () => {
    const dir = await mkdtemp(resolve(tmpdir(), "ds-enforcement-"));
    try {
      for (const folder of ["app", "components/ui", "src", "lib", "hooks"]) await mkdir(resolve(dir, folder), { recursive: true });
      await writeFile(resolve(dir, "DESIGN.md"), await readFile(resolve(root, "DESIGN.md"), "utf8"));
      await generateTheme(dir);
      await writeFile(resolve(dir, "app/globals.css"), "");
      await writeFile(resolve(dir, "eslint.design.config.mjs"), `import config from ${JSON.stringify(pathToFileURL(resolve(root, "eslint.design.config.mjs")).href)}; export default [...config, {settings:{react:{version:'19.2'},shadcn:{ui:'@/components/ui'}}}];`);
      for (const meta of componentMetadata) {
        const names = [...new Set([...meta.exports, ...(meta.nonComponentExports ?? [])])];
        await writeFile(resolve(dir, meta.source), names.map(n => `export const ${n} = () => null;`).join("\n") + (meta.defaultExport ? `\nexport default ${meta.defaultExport};` : ""));
      }
      const code = `import { Button } from '@/components/ui/button'; export const View = () => <Button className="p-[13px] w-[9px] bg-[#123456]"/>;`;
      await writeFile(resolve(dir, "app/a.tsx"), code);
      await validate(dir, ["--baseline"]);
      const baselinePath = resolve(dir, "ds-baseline.json");
      const before = await readFile(baselinePath, "utf8");
      const baseline = JSON.parse(before);
      expect(Object.keys(baseline)).toHaveLength(3);
      expect(Object.keys(baseline).every(k => JSON.parse(k)[1] === "shadcn/no-arbitrary-values")).toBe(true);
      await validate(dir, ["--ci"]);
      expect(await readFile(baselinePath, "utf8")).toBe(before);
      await expect(validate(dir, ["--baseline"])).rejects.toThrow("already initialized");
      await writeFile(resolve(dir, "app/a.tsx"), code.replace('p-[13px] w-[9px] bg-[#123456]', 'w-full'));
      await expect(validate(dir, ["--ci"])).rejects.toThrow("Stale baseline");
      expect(await readFile(baselinePath, "utf8")).toBe(before);
      await validate(dir, ["--hook"], JSON.stringify({ tool_input: { file_path: resolve(dir, "app/a.tsx") } }));
      expect(JSON.parse(await readFile(baselinePath, "utf8"))).toEqual({});
    } finally { await rm(dir, { recursive: true, force: true }); }
  }, 60000);
  it("excludes primitives, prototypes, tests and non-UI paths", async () => {
    for (const file of ["components/ui/button.tsx", "app/(main)/proto/a.tsx", "app/a.test.tsx", "lib/tests/setup.component.tsx", "DESIGN.md", "scripts/a.ts", "eslint.config.mjs"]) {
      expect(isUI(file)).toBe(false);
      await validate("/missing-root", ["--hook"], JSON.stringify({ tool_input: { file_path: file } }));
    }
    expect(isUI("lib/chart-colors.ts")).toBe(true);
  });
  it("never baselines theme drift, even on initialization or a UI hook", async () => {
    const dir = await mkdtemp(resolve(tmpdir(), "ds-validate-"));
    try {
      await mkdir(resolve(dir, "app"));
      await writeFile(resolve(dir, "DESIGN.md"), await readFile(resolve(root, "DESIGN.md"), "utf8"));
      await generateTheme(dir);
      await writeFile(resolve(dir, "app/theme.generated.css"), "drift");
      for (const args of [["--baseline"], ["--ci"], ["--hook"]]) await expect(validate(dir, args, JSON.stringify({ tool_input: { file_path: "app/a.tsx" } }))).rejects.toThrow("stale");
      await expect(readFile(resolve(dir, "ds-baseline.json"))).rejects.toThrow();
    } finally { await rm(dir, { recursive: true, force: true }); }
  });
  it("probes real plugin recognition, aliases, raw colors and arbitrary selectors", async () => {
    const eslint = new ESLint({ cwd: root, overrideConfigFile: resolve(root, "eslint.design.config.mjs") });
    const results: { component: string; export: string; recognized: boolean }[] = [];
    for (const meta of componentMetadata) {
      for (const name of meta.exports) {
        const binding = meta.defaultExport === name ? "Probe" : `{ ${name} as Probe }`;
        const code = `import ${binding} from '@/${meta.source.replace(/\.tsx?$/, "")}'; export const View = () => <Probe className="bg-primary"/>;`;
        const [result] = await eslint.lintText(code, { filePath: "app/design-probe.tsx" });
        expect(result.messages.some(m => m.fatal)).toBe(false);
        results.push({ component: meta.component, export: name, recognized: result.messages.some(m => m.ruleId === "shadcn/no-restyle") });
      }
    }
    console.log(`Plugin recognition probes: ${results.filter(r => r.recognized).length}/${results.length} exports across ${componentMetadata.length} modules; metadata fallback: ${results.filter(r => !r.recognized).map(r => r.export).join(", ")}`);
    expect(results.find(r => r.component === "Button")?.recognized).toBe(true);
    const [result] = await eslint.lintText(`export const View = () => <div className="[&>svg]:size-4 p-[13px] bg-red-500"/>;`, { filePath: "app/design-probe.tsx" });
    expect(result.messages.filter(m => m.ruleId === "shadcn/no-arbitrary-values")).toHaveLength(1);
    expect(result.messages.filter(m => m.ruleId === "shadcn/no-raw-colors")).toHaveLength(1);
  }, 60000);
});
