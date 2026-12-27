import { execFile } from "node:child_process"
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { delimiter, join } from "node:path"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"

import { afterAll, beforeAll, describe, expect, it } from "vitest"

import config from "../configs/oxlint.js"
import oxlintConfig from "../oxlint.config.ts"
import plugin from "../plugins/index.js"
import {
  slopProjectDiagnostics,
  slopProjectFiles,
} from "./fixtures/slop-project.js"

const execFileAsync = promisify(execFile)
const root = fileURLToPath(new URL("../", import.meta.url))
const binDir = join(root, "node_modules", ".bin")
const oxlintBin = join(binDir, "oxlint")
const configPath = join(root, "configs", "oxlint.js")

function severity(value) {
  return Array.isArray(value) ? value[0] : value
}

describe("configs/oxlint.js", () => {
  it("is what oxlint.config.ts exports", () => {
    expect(oxlintConfig).toBe(config)
  })

  it.each(["@xkjr/slopnot", "@xkjr/slopnot/oxlint"])(
    "is exported as %s",
    async (specifier) => {
      const module = await import(specifier)
      expect(module.default).toBe(config)
    }
  )

  it("declares the slopnot, perfectionist and no-only-tests JS plugins", () => {
    expect(config.jsPlugins.map((entry) => entry.name)).toEqual([
      "slopnot",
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

  it("points slopnot at the local plugin index", async () => {
    const entry = config.jsPlugins.find(({ name }) => name === "slopnot")
    expect(entry.specifier).toBe(
      new URL("../plugins/index.js", import.meta.url).href
    )
    const module = await import(entry.specifier)
    expect(module.default).toBe(plugin)
  })

  it("only enables slopnot rules that the plugin defines", () => {
    const enabled = Object.keys(config.rules)
      .filter((rule) => rule.startsWith("slopnot/"))
      .map((rule) => rule.slice("slopnot/".length))
    expect(enabled.length).toBeGreaterThan(0)
    for (const rule of enabled) {
      expect(Object.keys(plugin.rules)).toContain(rule)
    }
  })

  it("pins which slopnot rules are enabled", () => {
    expect(
      Object.keys(config.rules)
        .filter((rule) => rule.startsWith("slopnot/"))
        .toSorted()
    ).toEqual([
      "slopnot/no-array-filter-map",
      "slopnot/no-chained-type-asserts",
      "slopnot/no-conditional-empty-object-spread",
      "slopnot/no-instanceof",
      "slopnot/no-known-value-widening",
      "slopnot/no-module-mocking",
      "slopnot/no-object-params",
      "slopnot/no-reduce-accumulator-copy",
      "slopnot/no-reflect-apply",
      "slopnot/no-reflect-get",
      "slopnot/no-runtime-typeof",
      "slopnot/no-shape-in-symbol-names",
      "slopnot/no-ternary-in-jsx",
      "slopnot/no-unknown-parameters",
      "slopnot/no-unknown-returns",
      "slopnot/no-unknown-type-aliases",
      "slopnot/no-unsafe-dict-type",
      "slopnot/no-wide-then-assert",
      "slopnot/require-use-effect-arguments",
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

describe("oxlint CLI with configs/oxlint.js", () => {
  let dir

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), "slopnot-"))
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

  it("runs every enabled slopnot rule", async () => {
    const diagnostics = await lint(slopProjectFiles)
    expect(diagnostics).toHaveLength(slopProjectDiagnostics.length)
    expect(diagnostics).toEqual(expect.arrayContaining(slopProjectDiagnostics))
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
