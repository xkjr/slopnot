import { execFile } from "node:child_process"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { promisify } from "node:util"

import { afterAll, beforeAll, describe, expect, it } from "vitest"

import config from "../configs/bun.js"
import oxlintConfig from "../configs/oxlint.js"
import plugin from "../plugins/index.js"
import {
  slopProjectDiagnostics,
  slopProjectFiles,
} from "./fixtures/slop-project.js"

const execFileAsync = promisify(execFile)
const root = fileURLToPath(new URL("../", import.meta.url))
const configUrl = pathToFileURL(join(root, "configs", "bun.js")).href

// How a project uses the preset: `bun lint` picks up its oxlint.config.ts.
const preset = {
  "oxlint.config.ts": `export { default } from ${JSON.stringify(configUrl)};\n`,
}

describe("configs/bun.js", () => {
  it("is exported as @xkjr/slopnot/bun", async () => {
    const module = await import("@xkjr/slopnot/bun")
    expect(module.default).toBe(config)
  })

  it("differs from the oxlint preset only in await-thenable", () => {
    const { rules, ...rest } = config
    const { rules: oxlintRules, ...oxlintRest } = oxlintConfig
    expect(rest).toEqual(oxlintRest)
    expect(rules).toEqual({
      ...oxlintRules,
      "@typescript-eslint/await-thenable": "error",
    })
  })
})

describe("@xkjr/slopnot/plugin", () => {
  it("exports the slopnot plugin", async () => {
    const module = await import("@xkjr/slopnot/plugin")
    expect(module.default).toBe(plugin)
  })
})

describe("bun lint CLI", () => {
  let dir

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), "slopnot-bun-"))
  })

  afterAll(() => {
    rmSync(dir, { force: true, recursive: true })
  })

  async function run(config, files) {
    for (const name of ["oxlint.config.ts", "bunfig.toml"]) {
      rmSync(join(dir, name), { force: true })
    }
    for (const [name, contents] of Object.entries({ ...config, ...files })) {
      writeFileSync(join(dir, name), contents)
    }
    const result = await execFileAsync(
      "bun",
      ["lint", "--no-script", "-f", "json", ...Object.keys(files)],
      { cwd: dir }
    ).catch((error) => error)
    return JSON.parse(result.stdout)
  }

  // Next to an oxlint config, the json format is oxlint's.
  async function lint(config, files) {
    const { diagnostics } = await run(config, files)
    return diagnostics.map((diagnostic) => ({
      code: diagnostic.code,
      filename: diagnostic.filename,
      line: diagnostic.labels[0]?.span.line,
    }))
  }

  it("reports nothing for clean code", async () => {
    expect(
      await lint(preset, {
        "clean.ts": "export const total = [1, 2, 3].map(String);\n",
      })
    ).toEqual([])
  })

  it("runs every enabled slopnot rule", async () => {
    const diagnostics = await lint(preset, slopProjectFiles)
    expect(diagnostics).toHaveLength(slopProjectDiagnostics.length)
    expect(diagnostics).toEqual(expect.arrayContaining(slopProjectDiagnostics))
  })

  it("type-checks TypeScript files", async () => {
    expect(
      await lint(preset, {
        "types.ts": 'export const count: number = "one";\n',
      })
    ).toEqual([{ code: "typescript(TS2322)", filename: "types.ts", line: 1 }])
  })

  it("reports a Promise.all over promises mixed with plain values", async () => {
    expect(
      await lint(preset, {
        "mixed.ts":
          "export const settle = async (job: Promise<number>) => Promise.all([job, 1]);\n",
      })
    ).toEqual([
      { code: "typescript(await-thenable)", filename: "mixed.ts", line: 1 },
    ])
  })

  it("runs the perfectionist and no-only-tests JS plugins", async () => {
    const diagnostics = await lint(preset, {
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

  it("loads the plugin from bunfig.toml", async () => {
    // With bunfig.toml alone, the json format is ESLint's.
    const [{ messages }] = await run(
      {
        "bunfig.toml": [
          "[lint]",
          `plugins = [${JSON.stringify(join(root, "plugins", "index.js"))}]`,
          "",
          "[lint.rules]",
          '"slopnot/no-instanceof" = "error"',
          "",
        ].join("\n"),
      },
      {
        "guard.ts":
          "export const isMap = (value: Map<string, string> | Set<string>) => value instanceof Map;\n",
      }
    )
    expect(messages.map(({ line, ruleId }) => ({ line, ruleId }))).toEqual([
      { line: 1, ruleId: "slopnot/no-instanceof" },
    ])
  })
})
