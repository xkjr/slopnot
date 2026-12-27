/** A project that trips every slopnot rule once, except where noted. */
export const slopProjectFiles = {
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
}

/** What linting `slopProjectFiles` with a slopnot preset reports. */
export const slopProjectDiagnostics = [
  { code: "slopnot(no-reflect-get)", filename: "calls.ts", line: 1 },
  { code: "slopnot(no-reflect-apply)", filename: "calls.ts", line: 2 },
  {
    code: "slopnot(no-conditional-empty-object-spread)",
    filename: "calls.ts",
    line: 4,
  },
  { code: "slopnot(no-object-params)", filename: "calls.ts", line: 5 },
  { code: "slopnot(no-unknown-returns)", filename: "calls.ts", line: 6 },
  { code: "slopnot(no-ternary-in-jsx)", filename: "view.jsx", line: 1 },
  { code: "slopnot(no-unknown-type-aliases)", filename: "types.ts", line: 1 },
  { code: "slopnot(no-unsafe-dict-type)", filename: "types.ts", line: 2 },
  { code: "slopnot(no-known-value-widening)", filename: "types.ts", line: 3 },
  { code: "slopnot(no-known-value-widening)", filename: "types.ts", line: 4 },
  { code: "slopnot(no-wide-then-assert)", filename: "types.ts", line: 5 },
  { code: "slopnot(no-chained-type-asserts)", filename: "types.ts", line: 6 },
  {
    code: "slopnot(no-reduce-accumulator-copy)",
    filename: "types.ts",
    line: 7,
  },
  {
    code: "slopnot(require-use-effect-arguments)",
    filename: "effect.tsx",
    line: 3,
  },
  { code: "slopnot(no-instanceof)", filename: "slop.ts", line: 1 },
  { code: "slopnot(no-array-filter-map)", filename: "slop.ts", line: 2 },
  { code: "slopnot(no-unknown-parameters)", filename: "slop.ts", line: 3 },
  { code: "slopnot(no-runtime-typeof)", filename: "slop.ts", line: 4 },
  { code: "slopnot(no-shape-in-symbol-names)", filename: "slop.ts", line: 5 },
  { code: "slopnot(no-module-mocking)", filename: "slop.test.ts", line: 2 },
]
