import { noRuntimeTypeofRule } from "../plugins/no-runtime-typeof.js"
import { jsRuleTester, ruleTester } from "./rule-tester.js"

const runtimeTypeof = (location = {}) => ({
  messageId: "runtimeTypeof",
  ...location,
})

ruleTester.run("no-runtime-typeof", noRuntimeTypeofRule, {
  invalid: [
    {
      code: 'if (typeof value === "string") {}',
      errors: [
        runtimeTypeof({ column: 4, endColumn: 16, endLine: 1, line: 1 }),
      ],
      name: "comparison against a type tag",
    },
    {
      code: 'const isFn = typeof value === "function";',
      errors: [runtimeTypeof()],
      name: "boolean assignment",
    },
    {
      code: "const tag = typeof value;",
      errors: [runtimeTypeof()],
      name: "tag stored in a variable",
    },
    {
      code: "switch (typeof value) { default: }",
      errors: [runtimeTypeof()],
      name: "switch discriminant",
    },
    {
      code: 'const ok = typeof a === "number" && typeof b === "number";',
      errors: [runtimeTypeof({ column: 11 }), runtimeTypeof({ column: 36 })],
      name: "every operator is reported",
    },
    {
      code: 'if (typeof window === "undefined") {}',
      errors: [runtimeTypeof()],
      name: "environment detection",
    },
    {
      code: 'function f(value: string | number) { return typeof value === "string"; }',
      errors: [runtimeTypeof()],
      name: "narrowing a typed union",
    },
    {
      code: "const t: typeof x = typeof x;",
      errors: [runtimeTypeof({ column: 20 })],
      name: "only the runtime operator, not the type query",
    },
  ],
  valid: [
    "type T = typeof value;",
    "const x: typeof y = y;",
    "function f(value: typeof config) {}",
    "type Keys = keyof typeof config;",
    'import type { T } from "./t";\ntype U = typeof import("./t");',
    "let n = void 0;",
    "delete obj.key;",
    "const typeofValue = 1;",
    "value instanceof Map;",
  ],
})

jsRuleTester.run("no-runtime-typeof (js)", noRuntimeTypeofRule, {
  invalid: [{ code: 'typeof value === "object";', errors: [runtimeTypeof()] }],
  valid: ["const kind = value.kind;"],
})
