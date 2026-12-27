import { readdirSync } from "node:fs"
import { basename, join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

import { describe, expect, it } from "vitest"

import plugin from "../plugins/index.js"

const pluginsDir = fileURLToPath(new URL("../plugins/", import.meta.url))
const ruleFiles = readdirSync(pluginsDir)
  .filter((file) => file.endsWith(".js") && file !== "index.js")
  .toSorted()

describe("plugins/index.js", () => {
  it("names the plugin slopless", () => {
    expect(plugin.meta).toEqual({ name: "slopless" })
  })

  it("registers exactly one rule per rule file, keyed by file name", () => {
    expect(Object.keys(plugin.rules).toSorted()).toEqual(
      ruleFiles.map((file) => basename(file, ".js"))
    )
  })

  it.each(ruleFiles)("registers the rule exported by %s", async (file) => {
    const module = await import(pathToFileURL(join(pluginsDir, file)).href)
    const exported = Object.values(module)
    expect(exported).toHaveLength(1)
    expect(plugin.rules[basename(file, ".js")]).toBe(exported[0])
  })

  it.each(Object.entries(plugin.rules))(
    "%s has a create or createOnce entry point",
    (_name, rule) => {
      expect(rule.create ?? rule.createOnce).toEqual(expect.any(Function))
    }
  )

  it("pins each rule's meta.type", () => {
    expect(
      Object.fromEntries(
        Object.entries(plugin.rules).map(([name, rule]) => [
          name,
          rule.meta?.type,
        ])
      )
    ).toEqual({
      "no-array-filter-map": "suggestion",
      "no-chained-type-asserts": "problem",
      "no-conditional-empty-object-spread": "suggestion",
      "no-instanceof": undefined,
      "no-known-value-widening": "problem",
      "no-module-mocking": "problem",
      "no-object-params": "problem",
      "no-reduce-accumulator-copy": "problem",
      "no-reflect-apply": "problem",
      "no-reflect-get": "problem",
      "no-runtime-typeof": "problem",
      "no-shape-in-symbol-names": "suggestion",
      "no-ternary-in-jsx": "suggestion",
      "no-unknown-parameters": "problem",
      "no-unknown-returns": "problem",
      "no-unknown-type-aliases": "problem",
      "no-unsafe-dict-type": "problem",
      "no-wide-then-assert": "problem",
      "require-use-effect-arguments": "problem",
    })
  })

  it.each(
    Object.entries(plugin.rules).filter(([, rule]) => rule.meta?.messages)
  )("%s documents itself and has non-empty messages", (_name, rule) => {
    expect(rule.meta.docs.description).toEqual(expect.any(String))
    expect(rule.meta.docs.description.length).toBeGreaterThan(0)
    for (const message of Object.values(rule.meta.messages)) {
      expect(message).toEqual(expect.any(String))
      expect(message.length).toBeGreaterThan(0)
    }
  })

  it("pins which rules use messageIds vs inline messages", () => {
    expect(
      Object.entries(plugin.rules)
        .filter(([, rule]) => !rule.meta?.messages)
        .map(([name]) => name)
        .toSorted()
    ).toEqual(["no-instanceof", "require-use-effect-arguments"])
  })

  it("pins the messageIds of every rule", () => {
    expect(
      Object.fromEntries(
        Object.entries(plugin.rules).map(([name, rule]) => [
          name,
          Object.keys(rule.meta?.messages ?? {}),
        ])
      )
    ).toEqual({
      "no-array-filter-map": ["arrayFilterMap"],
      "no-chained-type-asserts": ["chained"],
      "no-conditional-empty-object-spread": ["avoid"],
      "no-instanceof": [],
      "no-known-value-widening": ["widening"],
      "no-module-mocking": ["moduleMock"],
      "no-object-params": ["objectParameter"],
      "no-reduce-accumulator-copy": ["accumulatorCopy"],
      "no-reflect-apply": ["reflectApply"],
      "no-reflect-get": ["reflectGet"],
      "no-runtime-typeof": ["runtimeTypeof"],
      "no-shape-in-symbol-names": ["shapeName"],
      "no-ternary-in-jsx": ["ternaryInJsx"],
      "no-unknown-parameters": ["unknownParameter"],
      "no-unknown-returns": ["unknownReturn"],
      "no-unknown-type-aliases": ["unknownAlias"],
      "no-unsafe-dict-type": ["unsafeDictionary"],
      "no-wide-then-assert": ["widenThenAssert"],
      "require-use-effect-arguments": [],
    })
  })
})
