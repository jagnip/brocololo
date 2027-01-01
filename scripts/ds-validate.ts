import { readFile, writeFile, readdir } from "node:fs/promises";
import { resolve, relative, dirname, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import ts from "typescript";
import { ESLint } from "eslint";
import { compile } from "tailwindcss";
import { componentMetadata, type ComponentMeta } from "../design-system";
import { generateTheme, parseDesignSource, type DesignSource } from "./ds-theme";

export type Finding = { file: string; line: number; rule: string; text: string; message: string; start: number; end: number };
export type Baseline = Record<string, number>;
export const keyOf = (f: Finding) => JSON.stringify([f.file, f.rule, f.text]);
export const isUI = (file: string) => /^(app|components|src|lib|hooks)\//.test(file) && /\.(?:css|[jt]sx?)$/.test(file) &&
  !/(?:^|\/)(?:ui|proto|tests|__tests?__|__test-view__|__test-e2e__)(?:\/|$)/.test(file) &&
  !/\.(?:test|spec|stories)\.[jt]sx?$/.test(file) && file !== "app/theme.generated.css" && !file.endsWith(".d.ts");

export function verifyMetadata(root: string, metadata: ComponentMeta[] = componentMetadata) {
  const program = ts.createProgram(metadata.map(m => resolve(root, m.source)), { noResolve: true, jsx: ts.JsxEmit.Preserve });
  const checker = program.getTypeChecker();
  for (const meta of metadata) {
    const source = program.getSourceFile(resolve(root, meta.source));
    const symbol = source && checker.getSymbolAtLocation(source);
    if (!symbol) throw new Error(`Metadata source not found: ${meta.source}`);
    const exports = checker.getExportsOfModule(symbol);
    for (const name of [...meta.exports, ...(meta.nonComponentExports ?? []), ...(meta.defaultExport ? ["default"] : [])]) {
      const exported = exports.find(s => s.name === name) ?? (name === meta.defaultExport ? exports.find(s => s.name === "default") : undefined);
      const value = exported && (exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported);
      if (!value || (!meta.nonComponentExports?.includes(name) && !(value.flags & ts.SymbolFlags.Value))) throw new Error(`${meta.source}: metadata names missing/non-value export ${name}`);
    }
    for (const name of Object.keys(meta.contracts ?? {})) if (!meta.exports.includes(name)) throw new Error(`${meta.source}: contract names unknown export ${name}`);
  }
}

export function reconcile(findings: Finding[], baseline: Baseline, ci = false, scope?: string) {
  const counts: Baseline = {};
  for (const finding of findings) counts[keyOf(finding)] = (counts[keyOf(finding)] ?? 0) + 1;
  const errors = Object.entries(counts).filter(([key, count]) => count > (baseline[key] ?? 0)).map(([key, count]) => `New design debt (${count} > ${baseline[key] ?? 0}): ${key}`);
  const next = { ...baseline };
  for (const [key, count] of Object.entries(baseline)) {
    if (scope && JSON.parse(key)[0] !== scope) continue;
    const current = counts[key] ?? 0;
    if (ci && current < count) errors.push(`Stale baseline (${count} > ${current}): ${key}`);
    if (current) next[key] = Math.min(count, current);
    else delete next[key];
  }
  return { errors, next, counts };
}

/** Static branches, local bindings, helpers, arrays and object keys; no runtime evaluation. */
export function inspectSource(file: string, text: string, design: DesignSource, metadata: ComponentMeta[] = componentMetadata) {
  const findings: Finding[] = [];
  const owned: { start: number; end: number; classes: string[] }[] = [];
  const classValues: { text: string; start: number; end: number }[] = [];
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const add = (rule: string, value: string, start: number, end: number, message: string) => findings.push({ file, line: text.slice(0, start).split("\n").length, rule, text: value, start, end, message });
  const tokens = new Set(design.theme.blocks.flatMap(b => b.groups.flatMap(g => Object.keys(g.declarations))));
  const emptyY = new Set([...tokens].filter(t => /^--spacing-empty(?:-[a-z]+)*-y$/.test(t)).map(t => t.slice("--spacing-".length)));
  const rawDesign = design as DesignSource & { deprecatedTokens?: Record<string, string> };
  const deprecated = rawDesign.deprecatedTokens ?? {};
  const bindings = new Map<string, ts.Expression>();
  const imported = new Map<string, { meta: ComponentMeta; name: string }>();
  function collect(node: ts.Node) {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) bindings.set(node.name.text, node.initializer);
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const spec = node.moduleSpecifier.text;
      const path = spec.startsWith("@/") ? spec.slice(2) : spec.startsWith(".") ? posix.normalize(posix.join(posix.dirname(file), spec)) : spec;
      const meta = metadata.find(m => m.source.replace(/\.[^.]+$/, "") === path.replace(/\.[jt]sx?$/, ""));
      if (meta) {
        const clause = node.importClause;
        if (clause?.name && meta.defaultExport) imported.set(clause.name.text, { meta, name: meta.defaultExport });
        if (clause?.namedBindings && ts.isNamedImports(clause.namedBindings)) for (const item of clause.namedBindings.elements) {
          const name = (item.propertyName ?? item.name).text;
          if (meta.exports.includes(name)) imported.set(item.name.text, { meta, name });
        }
        if (clause?.namedBindings && ts.isNamespaceImport(clause.namedBindings)) for (const name of meta.exports) imported.set(`${clause.namedBindings.name.text}.${name}`, { meta, name });
      }
    }
    ts.forEachChild(node, collect);
  }
  collect(source);
  function values(node: ts.Node, seen = new Set<string>()): { text: string; node: ts.Node }[] {
    if (ts.isStringLiteralLike(node)) return [{ text: node.text, node }];
    if (ts.isTemplateExpression(node)) {
      let alternatives = [node.head.text];
      for (const span of node.templateSpans) {
        const resolved = values(span.expression, seen);
        if (!resolved.length) return []; // Do not turn an unknown fragment into a fake utility.
        alternatives = alternatives.flatMap(prefix => resolved.map(v => prefix + v.text + span.literal.text));
      }
      return alternatives.map(text => ({ text, node }));
    }
    if (ts.isIdentifier(node) && !seen.has(node.text) && bindings.has(node.text)) return values(bindings.get(node.text)!, new Set([...seen, node.text]));
    if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) return values(node.expression, seen);
    if (ts.isConditionalExpression(node)) return [...values(node.whenTrue, seen), ...values(node.whenFalse, seen)];
    if (ts.isBinaryExpression(node)) {
      const left = values(node.left, seen);
      const right = values(node.right, seen);
      if (node.operatorToken.kind === ts.SyntaxKind.PlusToken) return left.flatMap(a => right.map(b => ({ text: a.text + b.text, node })));
      return [...left, ...right];
    }
    if (ts.isCallExpression(node) && /^(?:cn|cx|clsx|twMerge|twJoin|classNames)$/.test(node.expression.getText(source))) return node.arguments.flatMap(arg => values(arg, seen));
    if (ts.isArrayLiteralExpression(node)) return node.elements.flatMap(arg => values(arg, seen));
    if (ts.isObjectLiteralExpression(node)) return node.properties.flatMap(p => ts.isPropertyAssignment(p) ? [{ text: p.name.getText(source).replace(/^['"]|['"]$/g, ""), node: p.name }] : []);
    if (ts.isJsxExpression(node) && node.expression) return values(node.expression, seen);
    return [];
  }
  function styleKeys(node: ts.Node, seen = new Set<string>()): string[] {
    if (ts.isJsxExpression(node) && node.expression) return styleKeys(node.expression, seen);
    if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) return styleKeys(node.expression, seen);
    if (ts.isIdentifier(node) && bindings.has(node.text) && !seen.has(node.text)) return styleKeys(bindings.get(node.text)!, new Set([...seen, node.text]));
    if (ts.isConditionalExpression(node)) return [...styleKeys(node.whenTrue, seen), ...styleKeys(node.whenFalse, seen)];
    if (ts.isObjectLiteralExpression(node)) return node.properties.flatMap(p => ts.isSpreadAssignment(p) ? styleKeys(p.expression, seen) : p.name ? [p.name.getText(source).replace(/^['"]|['"]$/g, "")] : []);
    return [];
  }
  function visit(node: ts.Node) {
    if (ts.isJsxAttribute(node) && node.name.getText(source) === "className" && node.initializer) for (const value of values(node.initializer)) for (const cls of value.text.split(/\s+/).filter(Boolean)) classValues.push({ text: cls, start: node.getStart(source), end: node.end });
    if (ts.isJsxAttribute(node) && node.name.getText(source) === "className" && node.initializer) {
      const classes = values(node.initializer).flatMap(v => v.text.split(/\s+/).filter(Boolean));
      const start = node.getStart(source);
      if (classes.includes("type-h1")) add("ds/no-type-h1", "type-h1", start, node.end, "type-h1 is retired: pages are named by the header, so use type-h2 for a section heading or type-title for a card, row or empty-state title.");
      const emptyPadding = classes.find(c => /^(?:[^:]*:)*p[ty]-/.test(c) && emptyY.has(c.replace(/^(?:[^:]*:)*p[ty]-/, "")));
      if (emptyPadding && classes.some(c => /(?:^|:)border-dashed$/.test(c)) && file !== "components/empty-state.tsx") add("ds/empty-state", "border-dashed+" + emptyPadding, start, node.end, "A dashed border with empty-state padding is a hand-built empty state; use EmptyState from components/empty-state.tsx (size page, section or inline). See docs/design-system-components.md.");
    }
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const match = imported.get(node.tagName.getText(source));
      if (match) {
        const { meta, name } = match;
        const contract = meta.contracts?.[name] ?? meta;
        const exceptions = meta.exceptions?.filter(e => e.source === file && e.exports.includes(name)) ?? [];
        const classes = [...contract.allowedClasses, ...exceptions.flatMap(e => e.allowedClasses)].map(p => new RegExp(p));
        const styles = [...contract.allowedStyles, ...exceptions.flatMap(e => e.allowedStyles)];
        for (const attr of node.attributes.properties) if (ts.isJsxAttribute(attr) && attr.initializer) {
          if (attr.name.getText(source) === "className") {
            const resolved = values(attr.initializer);
            owned.push({ start: attr.getStart(source), end: attr.end, classes: resolved.flatMap(v => v.text.split(/\s+/).filter(Boolean)) });
            for (const value of resolved) {
              owned.push({ start: value.node.getStart(source), end: value.node.end, classes: value.text.split(/\s+/).filter(Boolean) });
              for (const cls of value.text.split(/\s+/).filter(Boolean)) if (!classes.some(p => p.test(cls))) add("ds/no-restyle", cls, value.node.getStart(source), value.node.end, `${name} owns appearance; use its variants or a layout wrapper. See ${meta.source} metadata.`);
            }
          }
          if (attr.name.getText(source) === "style") for (const key of styleKeys(attr.initializer)) if (!styles.includes(key)) add("ds/style-contract", key, attr.getStart(source), attr.end, `${name} does not permit style.${key}; use a component variant or layout wrapper.`);
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  if (!file.endsWith(".css")) visit(source);
  // Variables are resolved against the authoritative declarations and referenced aliases.
  const known = new Set(tokens);
  for (const block of design.theme.blocks) for (const group of block.groups) for (const value of Object.values(group.declarations)) for (const match of value.matchAll(/var\((--[\w-]+)/g)) known.add(match[1]);
  const scanTokens = (value: string, offset: number) => {
    for (const match of value.matchAll(/(?:var\(\s*|\()(--[\w-]+)/g)) {
      const token = match[1];
      if (!known.has(token) || deprecated[token]) add(deprecated[token] ? "ds/deprecated-token" : "ds/unknown-token", token, offset + match.index!, offset + match.index! + match[0].length, deprecated[token] ? `Use ${deprecated[token]} instead of ${token}.` : `${token} is not declared by DESIGN.md; use an existing token.`);
    }
  };
  // Complements plugin class checks: CSS declarations and helper-returned color strings.
  const scanColors = (value: string, offset: number) => {
    for (const match of value.matchAll(/#(?:[\da-fA-F]{8}|[\da-fA-F]{6}|[\da-fA-F]{4}|[\da-fA-F]{3})\b|\b(?:rgba?|hsla?|oklch|oklab)\([^)]*\)/g)) {
      if (match[0].includes("var(")) continue;
      add("shadcn/no-raw-colors", match[0], offset + match.index!, offset + match.index! + match[0].length, "Use a semantic role from DESIGN.md; choose by job.");
    }
  };
  if (file.endsWith(".css")) {
    const css = text.replace(/\/\*[\s\S]*?\*\//g, m => " ".repeat(m.length));
    scanColors(css, 0);
    scanTokens(css, 0);
  }
  else {
    // DESIGN.md Copy rules. Generated clients are not UI copy.
    const checkCopy = !file.startsWith("src/generated/");
    const scanCopy = (value: string, start: number) => {
      if (!checkCopy) return;
      const optional = /\(optional\)/i.exec(value);
      if (optional) add("ds/copy-optional", optional[0], start + optional.index, start + optional.index + optional[0].length, "Remove \"(optional)\" from the text and pass the optional prop to Label or FormLabel.");
      // A lone dash marks a missing value; a dash between words is a sentence interrupter.
      const dash = /[\p{L}\p{N}][^\S\n]*—[^\S\n]*[\p{L}\p{N}]/u.exec(value);
      if (dash) add("ds/copy-em-dash", "—", start + dash.index, start + dash.index + dash[0].length, "Replace the em dash with a period or comma, and split the sentence if needed.");
    };
    const strings = (node: ts.Node) => {
      if (ts.isStringLiteralLike(node)) {
        scanColors(node.text, node.getStart(source) + 1);
        scanTokens(node.text, node.getStart(source) + 1);
        scanCopy(node.text, node.getStart(source) + 1);
      }
      else if (ts.isJsxText(node)) scanCopy(node.text, node.getStart(source));
      else if (ts.isTemplateExpression(node)) {
        scanCopy(node.head.text, node.head.getStart(source) + 1);
        for (const span of node.templateSpans) scanCopy(span.literal.text, span.literal.getStart(source) + 1);
      }
      if (checkCopy && ts.isJsxAttribute(node) && node.name.getText(source) === "placeholder" && node.initializer) {
        const init = node.initializer;
        const literal = ts.isStringLiteral(init) ? init : ts.isJsxExpression(init) && init.expression && ts.isStringLiteralLike(init.expression) ? init.expression : undefined;
        if (literal && /^Enter\b/.test(literal.text)) add("ds/copy-placeholder", literal.text, literal.getStart(source), literal.getEnd(), "Placeholders give an example, such as \"e.g. Lidl, Tesco\". Don't repeat the label with \"Enter …\".");
      }
      ts.forEachChild(node, strings);
    };
    strings(source);
  }
  return { findings, owned, classValues };
}

/** Ask Tailwind itself about token utilities; no second list of scale values. */
export async function unknownTokenClasses(css: string, classes: string[]) {
  // Inputs are the explicit default theme, generated theme and local globals;
  // stylesheet imports are not a second token authority.
  const compiler = await compile(css.replace(/@import\s+["'][^"']+["'][^;]*;/g, ""));
  const candidates = new Set(classes.filter(c => /^(?:[^\[\]]*:)*(?:bg|text|border|ring|fill|stroke|shadow|rounded)-[a-z]/.test(c) && !c.includes("[") && !c.includes("(")));
  const invalid = new Set<string>();
  let previous = compiler.build([]);
  const seen: string[] = [];
  for (const candidate of candidates) {
    seen.push(candidate);
    const current = compiler.build(seen);
    if (current === previous) invalid.add(candidate);
    previous = current;
  }
  return invalid;
}

async function filesUnder(root: string, dir = ""): Promise<string[]> {
  const entries = await readdir(resolve(root, dir), { withFileTypes: true });
  const results = await Promise.all(entries.map(e => e.isDirectory() ? filesUnder(root, posix.join(dir, e.name)) : [posix.join(dir, e.name)]));
  return results.flat();
}

export async function validate(root: string, args: string[], input = "") {
  const hook = args.includes("--hook");
  const ci = args.includes("--ci");
  const initialize = args.includes("--baseline");
  if (args.some(a => !["--hook", "--ci", "--baseline"].includes(a)) || args.length > 1) throw new Error("Usage: ds-validate.ts [--hook|--ci|--baseline]");
  let edited: string | undefined;
  if (hook) {
    const payload = JSON.parse(input);
    if (typeof payload.tool_input?.file_path !== "string") throw new Error("Hook requires tool_input.file_path");
    edited = relative(root, resolve(root, payload.tool_input.file_path)).split("\\").join("/");
    if (!isUI(edited)) return;
  }
  await generateTheme(root, true); // Never baselined, including --baseline and --hook.
  verifyMetadata(root);
  const design = parseDesignSource(await readFile(resolve(root, "DESIGN.md"), "utf8"));
  const files = edited ? [edited] : (await Promise.all(["app", "components", "src", "lib", "hooks"].map(d => filesUnder(root, d)))).flat().filter(isUI).sort();
  const findings: Finding[] = [];
  const sources = new Map<string, ReturnType<typeof inspectSource>>();
  for (const file of files) {
    const result = inspectSource(file, await readFile(resolve(root, file), "utf8"), design);
    sources.set(file, result);
    findings.push(...result.findings);
  }
  const themeCSS = await readFile(createRequire(import.meta.url).resolve("tailwindcss/theme.css"), "utf8");
  const globalsCSS = await readFile(resolve(root, "app/globals.css"), "utf8");
  const generatedCSS = await readFile(resolve(root, "app/theme.generated.css"), "utf8");
  const unknown = await unknownTokenClasses(`${themeCSS}\n${generatedCSS}\n${globalsCSS}\n@tailwind utilities;`, [...sources.values()].flatMap(s => s.classValues.map(c => c.text)));
  for (const [file, source] of sources) for (const value of source.classValues) if (unknown.has(value.text)) {
    const text = await readFile(resolve(root, file), "utf8");
    findings.push({ file, line: text.slice(0, value.start).split("\n").length, rule: "ds/unknown-token", text: value.text, start: value.start, end: value.end, message: "Tailwind cannot resolve this token utility from DESIGN.md, theme aliases or the default scale; choose an existing token." });
  }
  const eslint = new ESLint({ cwd: root, overrideConfigFile: resolve(root, "eslint.design.config.mjs") });
  const results = await eslint.lintFiles(files.filter(f => !f.endsWith(".css")));
  for (const result of results) {
    const file = relative(root, result.filePath).split("\\").join("/");
    const text = await readFile(result.filePath, "utf8");
    for (const message of result.messages) {
      if (!message.ruleId?.startsWith("shadcn/")) throw new Error(`${file}:${message.line} ${message.ruleId ?? "parse"}: ${message.message}`);
      const start = text.split("\n").slice(0, message.line - 1).reduce((n, l) => n + l.length + 1, 0) + message.column - 1;
      const end = message.endLine === message.line ? start + (message.endColumn ?? message.column) - message.column : start + 1;
      const offending = /^"([^"]+)"/.exec(message.message)?.[1] ?? text.slice(start, Math.max(start + 1, end));
      // Metadata owns resolved call-site contracts, including approved exceptions.
      if (message.ruleId === "shadcn/no-restyle" && sources.get(file)?.owned.some(r => start >= r.start && start <= r.end && r.classes.includes(offending))) continue;
      if (findings.some(f => f.file === file && f.rule === message.ruleId && f.text === offending && f.start >= start && f.start <= end)) continue;
      // A raw/arbitrary utility already violates ownership; keep the more specific
      // plugin diagnostic rather than reporting the same class a second time.
      if (message.ruleId !== "shadcn/no-restyle") {
        for (let i = findings.length - 1; i >= 0; i--) {
          const finding = findings[i];
          const ownershipOverlap = finding.rule === "ds/no-restyle" && finding.text === offending && start >= finding.start && start <= finding.end;
          const rawOverlap = finding.rule === "shadcn/no-raw-colors" && finding.start >= start && finding.end <= end && offending.includes(finding.text);
          if (finding.file === file && (ownershipOverlap || rawOverlap)) findings.splice(i, 1);
        }
      }
      findings.push({ file, line: message.line, rule: message.ruleId!, text: offending, message: message.message, start, end });
    }
  }
  const path = resolve(root, "ds-baseline.json");
  let baseline: Baseline;
  try { baseline = JSON.parse(await readFile(path, "utf8")); }
  catch (error) { if (!initialize || (error as NodeJS.ErrnoException).code !== "ENOENT") throw error; baseline = {}; }
  for (const [key, count] of Object.entries(baseline)) {
    const parsed = JSON.parse(key);
    if (!Array.isArray(parsed) || parsed.length !== 3 || !parsed.every(p => typeof p === "string") || !Number.isSafeInteger(count) || count < 1) throw new Error("Invalid ds-baseline.json entry");
  }
  const result = reconcile(findings, baseline, ci, edited);
  if (initialize) {
    if (Object.keys(baseline).length) throw new Error("Baseline already initialized; new debt cannot be accepted silently. Review an explicit baseline change instead.");
    await writeFile(path, JSON.stringify(result.counts, null, 2) + "\n");
  } else {
    if (result.errors.length) {
      for (const finding of findings) if ((result.counts[keyOf(finding)] ?? 0) > (baseline[keyOf(finding)] ?? 0)) console.error(`${finding.file}:${finding.line} ${finding.rule} ${finding.text}: ${finding.message}`);
      throw new Error(result.errors.join("\n"));
    }
    if (!ci) await writeFile(path, JSON.stringify(result.next, null, 2) + "\n");
  }
  const counts = initialize ? result.counts : result.next;
  const byRule: Record<string, number> = {};
  for (const [key, count] of Object.entries(counts)) byRule[JSON.parse(key)[1]] = (byRule[JSON.parse(key)[1]] ?? 0) + count;
  console.log(`Design check: ${files.length} files; baseline ${Object.keys(counts).length} entries / ${Object.values(counts).reduce((a, b) => a + b, 0)} findings. ${JSON.stringify(byRule)}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const stdin = async () => { let text = ""; for await (const chunk of process.stdin) text += chunk; return text; };
  (async () => validate(resolve(dirname(fileURLToPath(import.meta.url)), ".."), args, args.includes("--hook") ? await stdin() : ""))().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = args.includes("--hook") ? 2 : 1;
  });
}
