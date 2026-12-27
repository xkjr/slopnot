import { execFile } from "node:child_process"
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { delimiter, join } from "node:path"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"

import { afterAll, beforeAll, describe, expect, it } from "vitest"

import config from "../index.js"
import oxlintConfig from "../oxlint.config.ts"
import plugin from "../plugins/index.js"

const execFileAsync = promisify(execFile)
const root = fileURLToPath(new URL("../", import.meta.url))
const binDir = join(root, "node_modules", ".bin")
const oxlintBin = join(binDir, "oxlint")
const configPath = join(root, "index.js")

function severity(value) {
  return Array.isArray(value) ? value[0] : value
}

describe("index.js config", () => {
  it("is what oxlint.config.ts exports", () => {
    expect(oxlintConfig).toBe(config)
  })

  it("is the package entry point", async () => {
    const module = await import("@xkjr/slopless")
    expect(module.default).toBe(config)
  })

  it("declares the slopless, perfectionist and no-only-tests JS plugins", () => {
    expect(config.jsPlugins.map((entry) => entry.name)).toEqual([
      "slopless",
      "perfectionist",
      "no-only-tests",
    ])
  })

  it.each(config.jsPlugins)(
    "resolves the $name plugin specifier to an existing file",
    ({ specifier }) => {
      expect(specifier.startsWith("file://")).toBe(true)
      expect(existsSync(fileURLToPath(specifier))).toBe(true)
    }
  )

  it("points slopless at the local plugin index", async () => {
    const entry = config.jsPlugins.find(({ name }) => name === "slopless")
    expect(entry.specifier).toBe(
      new URL("../plugins/index.js", import.meta.url).href
    )
    const module = await import(entry.specifier)
    expect(module.default).toBe(plugin)
  })

  it("only enables slopless rules that the plugin defines", () => {
    const enabled = Object.keys(config.rules)
      .filter((rule) => rule.startsWith("slopless/"))
      .map((rule) => rule.slice("slopless/".length))
    expect(enabled.length).toBeGreaterThan(0)
    for (const rule of enabled) {
      expect(Object.keys(plugin.rules)).toContain(rule)
    }
  })

  it("pins which slopless rules are enabled", () => {
    expect(
      Object.keys(config.rules)
        .filter((rule) => rule.startsWith("slopless/"))
        .toSorted()
    ).toEqual([
      "slopless/no-array-filter-map",
      "slopless/no-chained-type-asserts",
      "slopless/no-conditional-empty-object-spread",
      "slopless/no-instanceof",
      "slopless/no-known-value-widening",
      "slopless/no-module-mocking",
      "slopless/no-object-params",
      "slopless/no-reduce-accumulator-copy",
      "slopless/no-reflect-apply",
      "slopless/no-reflect-get",
      "slopless/no-runtime-typeof",
      "slopless/no-shape-in-symbol-names",
      "slopless/no-ternary-in-jsx",
      "slopless/no-unknown-parameters",
      "slopless/no-unknown-returns",
      "slopless/no-unknown-type-aliases",
      "slopless/no-unsafe-dict-type",
      "slopless/no-wide-then-assert",
      "slopless/require-use-effect-arguments",
    ])
  })

  it("uses only valid severities", () => {
    const allowed = ["off", "warn", "error", "allow", "deny", 0, 1, 2]
    for (const value of Object.values(config.rules)) {
      expect(allowed).toContain(severity(value))
    }
    for (const override of config.overrides) {
      for (const value of Object.values(override.rules)) {
        expect(allowed).toContain(severity(value))
      }
    }
  })

  it("keeps top-level rules sorted by name", () => {
    const names = Object.keys(config.rules)
    expect(names).toEqual(
      names.toSorted((left, right) => left.localeCompare(right))
    )
  })

  it("references only enabled plugin namespaces in rules", () => {
    const namespaces = new Set([
      ...config.plugins,
      ...config.jsPlugins.map(({ name }) => name),
      "@typescript-eslint",
      "import-x",
    ])
    const ruleNames = [
      ...Object.keys(config.rules),
      ...config.overrides.flatMap((override) => Object.keys(override.rules)),
    ]
    for (const rule of ruleNames.filter((name) => name.includes("/"))) {
      expect(namespaces).toContain(rule.slice(0, rule.lastIndexOf("/")))
    }
  })

  it("pins global options", () => {
    expect(config.categories).toEqual({ correctness: "off" })
    expect(config.env).toEqual({
      browser: true,
      builtin: true,
      es2024: true,
      node: true,
    })
    expect(config.options).toEqual({
      reportUnusedDisableDirectives: "error",
      typeAware: true,
      typeCheck: true,
    })
    expect(config.plugins).toEqual([
      "typescript",
      "import",
      "jsx-a11y",
      "oxc",
      "promise",
      "react",
      "unicorn",
      "vitest",
    ])
  })

  it("pins override file globs", () => {
    expect(config.overrides.map((override) => override.files)).toEqual([
      ["**/*.ts", "**/*.tsx", "**/*.mts", "**/*.cts"],
      [
        "**/*.{test,spec}.{js,jsx,ts,tsx,mjs,mts,cjs,cts}",
        "**/__tests__/**/*.{js,jsx,ts,tsx,mjs,mts,cjs,cts}",
      ],
    ])
  })

  it("matches the rule set snapshot", () => {
    expect({
      overrides: config.overrides.map((override) => override.rules),
      rules: config.rules,
    }).toMatchSnapshot()
  })
})

describe("oxlint CLI with index.js", () => {
  let dir

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), "slopless-"))
  })

  afterAll(() => {
    rmSync(dir, { force: true, recursive: true })
  })

  async function lint(files) {
    for (const [name, contents] of Object.entries(files)) {
      writeFileSync(join(dir, name), contents)
    }
    const result = await execFileAsync(
      oxlintBin,
      ["-c", configPath, "-f", "json", ...Object.keys(files)],
      // The type-aware backend (tsrs) is looked up on PATH.
      {
        cwd: dir,
        env: {
          ...process.env,
          PATH: `${binDir}${delimiter}${process.env.PATH}`,
        },
      }
    ).catch((error) => error)
    const { diagnostics } = JSON.parse(result.stdout)
    return diagnostics.map((diagnostic) => ({
      code: diagnostic.code,
      filename: diagnostic.filename,
      line: diagnostic.labels[0]?.span.line,
    }))
  }

  it("reports nothing for clean code", async () => {
    expect(
      await lint({
        "clean.ts": "export const total = [1, 2, 3].map(String);\n",
      })
    ).toEqual([])
  })

  it("runs every enabled slopless rule", async () => {
    const diagnostics = await lint({
      "calls.ts": [
        'export const read = (target: Map<string, number>) => Reflect.get(target, "size");',
        "export const call = (fn: () => number) => Reflect.apply(fn, undefined, []);",
        "const extra = { a: 1 };",
        "export const options = (flag: boolean) => ({ ...(flag ? extra : {}) });",
        "export const take = (value: object) => value;",
        "export const parse = (text: string): unknown => JSON.parse(text);",
        "",
      ].join("\n"),
      "effect.tsx": [
        'import { useEffect } from "react";',
        "export function App() {",
        "  useEffect(() => {});",
        "  return null;",
        "}",
        "",
      ].join("\n"),
      "react.d.ts": [
        'declare module "react" {',
        "  export function useEffect(effect: () => void, deps?: ReadonlyArray<string>): void;",
        "}",
        "",
      ].join("\n"),
      "slop.test.ts": [
        'import { vi } from "vitest";',
        'vi.mock("./slop");',
        "",
      ].join("\n"),
      "slop.ts": [
        "export const isMap = (value: Set<string> | Map<string, string>) => value instanceof Map;",
        "export const strings = [1, 2].filter(Boolean).map(String);",
        "export const accept = (input: unknown) => input;",
        'export const isText = (input: number | string) => typeof input === "string";',
        "export const userList: Array<string> = [];",
        "",
      ].join("\n"),
      "types.ts": [
        "export type Hidden = unknown;",
        "export type Bag = Record<string, unknown>;",
        "export const widened: unknown = 1;",
        'const broad = "a" as unknown;',
        "export const narrowed = broad as string;",
        "export const chained = (narrowed as number | string) as number;",
        "export const copies = [1, 2].reduce((acc: Array<number>, x) => acc.concat(x), []);",
        "",
      ].join("\n"),
      "view.jsx":
        'export const view = (ready) => <div>{ready ? "yes" : "no"}</div>;\n',
      "vitest.d.ts": [
        'declare module "vitest" {',
        "  export const vi: { mock(path: string): void };",
        "}",
        "",
      ].join("\n"),
    })
    expect(diagnostics).toHaveLength(20)
    expect(diagnostics).toEqual(
      expect.arrayContaining([
        { code: "slopless(no-reflect-get)", filename: "calls.ts", line: 1 },
        { code: "slopless(no-reflect-apply)", filename: "calls.ts", line: 2 },
        {
          code: "slopless(no-conditional-empty-object-spread)",
          filename: "calls.ts",
          line: 4,
        },
        { code: "slopless(no-object-params)", filename: "calls.ts", line: 5 },
        {
          code: "slopless(no-unknown-returns)",
          filename: "calls.ts",
          line: 6,
        },
        { code: "slopless(no-ternary-in-jsx)", filename: "view.jsx", line: 1 },
        {
          code: "slopless(no-unknown-type-aliases)",
          filename: "types.ts",
          line: 1,
        },
        {
          code: "slopless(no-unsafe-dict-type)",
          filename: "types.ts",
          line: 2,
        },
        {
          code: "slopless(no-known-value-widening)",
          filename: "types.ts",
          line: 3,
        },
        {
          code: "slopless(no-known-value-widening)",
          filename: "types.ts",
          line: 4,
        },
        {
          code: "slopless(no-wide-then-assert)",
          filename: "types.ts",
          line: 5,
        },
        {
          code: "slopless(no-chained-type-asserts)",
          filename: "types.ts",
          line: 6,
        },
        {
          code: "slopless(no-reduce-accumulator-copy)",
          filename: "types.ts",
          line: 7,
        },
        {
          code: "slopless(require-use-effect-arguments)",
          filename: "effect.tsx",
          line: 3,
        },
        { code: "slopless(no-instanceof)", filename: "slop.ts", line: 1 },
        {
          code: "slopless(no-array-filter-map)",
          filename: "slop.ts",
          line: 2,
        },
        {
          code: "slopless(no-unknown-parameters)",
          filename: "slop.ts",
          line: 3,
        },
        { code: "slopless(no-runtime-typeof)", filename: "slop.ts", line: 4 },
        {
          code: "slopless(no-shape-in-symbol-names)",
          filename: "slop.ts",
          line: 5,
        },
        {
          code: "slopless(no-module-mocking)",
          filename: "slop.test.ts",
          line: 2,
        },
      ])
    )
  })

  it("type-checks TypeScript files", async () => {
    expect(
      await lint({ "types.ts": 'export const count: number = "one";\n' })
    ).toEqual([{ code: "typescript(TS2322)", filename: "types.ts", line: 1 }])
  })

  it("allows instanceof checks against error classes", async () => {
    expect(
      await lint({
        "errors.ts":
          "export const isTypeError = (value: Error | string) => value instanceof TypeError;\n",
      })
    ).toEqual([])
  })

  it("runs the perfectionist and no-only-tests JS plugins", async () => {
    const diagnostics = await lint({
      "sorted.test.ts": [
        'import { it } from "vitest";',
        "export const value = { b: 1, a: 2 };",
        'it.only("runs", () => {});',
        "",
      ].join("\n"),
    })
    expect(diagnostics.map(({ code }) => code).toSorted()).toEqual(
      expect.arrayContaining([
        "no-only-tests(no-only-tests)",
        "perfectionist(sort-objects)",
      ])
    )
  })
})
