import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { componentMetadata } from "./index";
import type { StyleContract } from "./types";

const root = resolve(import.meta.dirname, "..");

function publicExports(source: string) {
  const file = ts.createSourceFile("source.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const names: string[] = [];
  for (const statement of file.statements) {
    if (ts.isExportAssignment(statement) && ts.isIdentifier(statement.expression)) {
      names.push(statement.expression.text);
    } else if (ts.isExportDeclaration(statement) && statement.exportClause && ts.isNamedExports(statement.exportClause)) {
      names.push(...statement.exportClause.elements.map((item) => item.name.text));
    } else if (ts.canHaveModifiers(statement) && ts.getModifiers(statement)?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)) {
      if (ts.isVariableStatement(statement)) {
        for (const declaration of statement.declarationList.declarations) {
          if (ts.isIdentifier(declaration.name)) names.push(declaration.name.text);
        }
      } else if ((ts.isFunctionDeclaration(statement) || ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement)) && statement.name) {
        names.push(statement.name.text);
      }
    }
  }
  return names;
}

function checkContract(contract: StyleContract) {
  expect(Array.isArray(contract.allowedClasses)).toBe(true);
  expect(Array.isArray(contract.allowedStyles)).toBe(true);
  for (const pattern of contract.allowedClasses) {
    expect(pattern.startsWith("^")).toBe(true);
    expect(pattern.endsWith("$")).toBe(true);
    expect(() => new RegExp(pattern)).not.toThrow();
  }
  expect(contract.allowedStyles.every((key) => typeof key === "string")).toBe(true);
}

describe("design-system metadata", () => {
  it("covers every UI module exactly once with a matching sidecar", () => {
    const sources = readdirSync(resolve(root, "components/ui")).filter((file) => file.endsWith(".tsx"));
    expect(componentMetadata.map((meta) => meta.source).sort()).toEqual(sources.map((file) => `components/ui/${file}`).sort());
    const sidecars = readdirSync(resolve(root, "design-system")).filter((file) => file.endsWith(".meta.ts"));
    expect(sidecars.sort()).toEqual(sources.map((file) => file.replace(".tsx", ".meta.ts")).sort());
  });

  for (const meta of componentMetadata) {
    it(`${meta.source}: shape, exports, regexes and source evidence`, () => {
      expect(meta.exports).toContain(meta.component);
      expect(meta.aliases.length).toBeGreaterThan(0);
      expect(meta.whenToUse.length).toBeGreaterThan(0);
      expect(["documented", "unresolved"]).toContain(meta.status);
      if (meta.status === "unresolved") expect(meta.unresolved?.length).toBeGreaterThan(0);
      // No design-system numeric limits were approved in Part 2.
      expect(meta.limits).toBeUndefined();
      for (const rule of meta.whenNotToUse) {
        expect(rule.when.length).toBeGreaterThan(0);
        expect(rule.why.length).toBeGreaterThan(0);
        expect(rule.instead.length).toBeGreaterThan(0);
      }
      const source = readFileSync(resolve(root, meta.source), "utf8");
      const declared = [...meta.exports, ...(meta.nonComponentExports ?? [])];
      expect([...new Set(declared)].sort()).toEqual([...new Set(publicExports(source))].sort());
      for (const name of meta.exports) expect(meta.aliases).toContain(name);
      if (meta.defaultExport) {
        expect(source).toContain(`export default ${meta.defaultExport}`);
        expect(meta.exports).toContain(meta.defaultExport);
      }
      checkContract(meta);
      for (const [name, contract] of Object.entries(meta.contracts ?? {})) {
        expect(meta.exports).toContain(name);
        checkContract(contract);
      }
      for (const exception of meta.exceptions ?? []) {
        expect(readFileSync(resolve(root, exception.source), "utf8").length).toBeGreaterThan(0);
        expect(exception.reason.length).toBeGreaterThan(0);
        for (const name of exception.exports) expect(meta.exports).toContain(name);
        checkContract(exception);
      }
      for (const [key, values] of Object.entries(meta.variants ?? {})) {
        expect(meta.exports).toContain(key.split(".")[0]);
        expect(values.length).toBeGreaterThan(0);
      }
      const exampleSource = readFileSync(resolve(root, meta.exampleSource), "utf8");
      expect(meta.example.length).toBeGreaterThan(0);
      expect(exampleSource).toContain(meta.example);
    });
  }

  it("has no UI or third-party runtime dependency in its data entry graph", () => {
    const files = readdirSync(resolve(root, "design-system")).filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"));
    for (const name of files) {
      const source = readFileSync(resolve(root, "design-system", name), "utf8");
      const file = ts.createSourceFile(name, source, ts.ScriptTarget.Latest, true);
      for (const statement of file.statements) {
        if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) {
          expect(statement.moduleSpecifier.text).toMatch(/^\.\/[^/]+$/);
          expect(statement.moduleSpecifier.text).not.toMatch(/\.test$/);
        }
      }
    }
  });

  it("keeps control styling out of layout defaults and preserves approved detail exceptions", () => {
    const button = componentMetadata.find((meta) => meta.component === "Button")!;
    const badge = componentMetadata.find((meta) => meta.component === "Badge")!;
    const allows = (contract: StyleContract, token: string) => contract.allowedClasses.some((pattern) => new RegExp(pattern).test(token));
    expect(allows(button, "md:w-full")).toBe(true);
    expect(allows(button, "flex-wrap")).toBe(true);
    expect(allows(button, "bg-primary")).toBe(false);
    expect(allows(button, "p-4")).toBe(false);
    expect(allows(button, "text-lg")).toBe(false);
    expect(allows(button, "w-[137px]")).toBe(false);
    expect(allows(badge, "tabular-nums")).toBe(true);
    expect(allows(badge, "font-normal")).toBe(false);
    expect(componentMetadata.some((meta) => meta.exports.includes("Table"))).toBe(false);
  });
});
