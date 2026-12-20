import { noUnknownTypeAliasesRule } from "../plugins/no-unknown-type-aliases.js"
import { ruleTester } from "./rule-tester.js"

const unknownAlias = (alias, location = {}) => ({
  data: { alias },
  messageId: "unknownAlias",
  ...location,
})

ruleTester.run("no-unknown-type-aliases", noUnknownTypeAliasesRule, {
  invalid: [
    {
      code: "type Payload = unknown;",
      errors: [
        unknownAlias("Payload", {
          column: 5,
          endColumn: 12,
          endLine: 1,
          line: 1,
        }),
      ],
      name: "direct unknown alias reports the alias name",
    },
    {
      code: "export type Payload = unknown;",
      errors: [unknownAlias("Payload", { column: 12, endColumn: 19 })],
      name: "exported alias",
    },
    {
      code: "declare type Payload = unknown;",
      errors: [unknownAlias("Payload")],
      name: "ambient alias",
    },
    {
      code: "type Payload = (unknown);",
      errors: [unknownAlias("Payload")],
      name: "parenthesized unknown",
    },
    {
      code: "type Payload = string | unknown;",
      errors: [unknownAlias("Payload")],
      name: "union containing unknown",
    },
    {
      code: "type Payload = string | (number | (unknown));",
      errors: [unknownAlias("Payload")],
      name: "nested parenthesized union",
    },
    {
      code: "type Payload<T> = unknown;",
      errors: [unknownAlias("Payload")],
      name: "generic alias whose body is unknown",
    },
    {
      code: "type Inner = unknown;\ntype Outer = Inner;",
      errors: [
        unknownAlias("Inner", { line: 1 }),
        unknownAlias("Outer", { column: 5, line: 2 }),
      ],
      name: "alias to an unknown alias reports both",
    },
    {
      code: "type Outer = Inner;\ntype Inner = unknown;",
      errors: [
        unknownAlias("Outer", { line: 1 }),
        unknownAlias("Inner", { line: 2 }),
      ],
      name: "forward-declared alias",
    },
    {
      code: "type A = B;\ntype B = C | string;\ntype C = unknown;",
      errors: [
        unknownAlias("A", { line: 1 }),
        unknownAlias("B", { line: 2 }),
        unknownAlias("C", { line: 3 }),
      ],
      name: "chained aliases",
    },
    {
      code: "type Box<T> = T;\ntype Payload = Box<unknown>;",
      errors: [unknownAlias("Payload", { line: 2 })],
      name: "generic alias instantiated with unknown",
    },
    {
      code: "type Box<T = unknown> = T;\ntype Payload = Box;",
      errors: [unknownAlias("Payload", { line: 2 })],
      name: "generic alias default",
    },
    {
      code: "type Pair<A, B = A> = B;\ntype Payload = Pair<unknown>;",
      errors: [unknownAlias("Payload", { line: 2 })],
      name: "default referencing an earlier explicit parameter",
    },
    {
      code: "type Pair<A = unknown, B = A | string> = B;\ntype Payload = Pair;",
      errors: [unknownAlias("Payload", { line: 2 })],
      name: "default referencing an earlier default",
    },
    {
      code: "type Inner<T> = T | string;\ntype Outer<U> = Inner<U>;\ntype Payload = Outer<unknown>;",
      errors: [unknownAlias("Payload", { line: 3 })],
      name: "argument forwarded through nested generic aliases",
    },
    {
      code: "type T = unknown;\ntype Box<U> = U;\ntype Payload = Box<T>;",
      errors: [
        unknownAlias("T", { line: 1 }),
        unknownAlias("Payload", { line: 3 }),
      ],
      name: "explicit argument resolved in the caller scope",
    },
    {
      code: "type Payload = Payload | unknown;",
      errors: [unknownAlias("Payload")],
      name: "recursive alias still matches its unknown branch",
    },
    {
      code: "{\n  type Payload = unknown;\n}",
      errors: [unknownAlias("Payload", { column: 7, line: 2 })],
      name: "block-scoped alias",
    },
    {
      code: "namespace Space {\n  type Inner = unknown;\n  export type Outer = Inner;\n}",
      errors: [
        unknownAlias("Inner", { line: 2 }),
        unknownAlias("Outer", { line: 3 }),
      ],
      name: "namespace-scoped aliases",
    },
    {
      code: "type Inner = string;\n{\n  type Inner = unknown;\n  type Outer = Inner;\n}\ntype Other = Inner;",
      errors: [
        unknownAlias("Inner", { line: 3 }),
        unknownAlias("Outer", { line: 4 }),
      ],
      name: "inner alias shadows outer alias only inside the block",
    },
    {
      code: "type Inner = unknown;\nfunction f() {\n  type Outer = Inner;\n}",
      errors: [
        unknownAlias("Inner", { line: 1 }),
        unknownAlias("Outer", { line: 3 }),
      ],
      name: "outer alias is visible in nested scopes",
    },
    {
      code: "type T = unknown;\ntype Payload<U> = T;",
      errors: [
        unknownAlias("T", { line: 1 }),
        unknownAlias("Payload", { line: 2 }),
      ],
      name: "unrelated type parameter does not shadow alias",
    },
    {
      code: 'import type { Inner } from "./inner";\ntype Inner = unknown;\ntype Payload = Inner;',
      errors: [unknownAlias("Inner", { line: 2 })],
      name: "import and alias with the same name are ambiguous",
    },
    {
      code: "type T = unknown;\ntype Box<T> = T;",
      errors: [unknownAlias("T", { line: 1 })],
      name: "type parameter shadows alias",
    },
    {
      code: "type K = unknown;\ntype M = { [K in string]: K };",
      errors: [unknownAlias("K", { line: 1 })],
      name: "mapped key shadows alias in the value type",
    },
    {
      code: "type U = unknown;\ntype C<T> = T extends Array<infer U> ? U : string;",
      errors: [unknownAlias("U", { line: 1 })],
      name: "infer shadows alias in the true branch",
    },
    {
      code: "type U = unknown;\ntype C<T> = T extends Array<infer U> ? string : U;",
      errors: [unknownAlias("U", { line: 1 })],
      name: "conditional types are not resolved even when a branch is unknown",
    },
    {
      code: "type K = unknown;\ntype M = { [K in string]: string } | K;",
      errors: [unknownAlias("K", { line: 1 }), unknownAlias("M", { line: 2 })],
      name: "mapped key does not shadow outside the mapped type",
    },
  ],
  valid: [
    "type Payload = string;",
    "type Payload = unknown[];",
    "type Payload = Array<unknown>;",
    "type Payload = Record<string, unknown>;",
    "type Payload = unknown & string;",
    "type Payload = { value: unknown };",
    "type Payload = () => unknown;",
    "type Payload = Promise<unknown>;",
    "type Payload = any;",
    "interface Payload { value: unknown }",
    "const value: unknown = 1;",
    "function f(value: unknown): unknown { return value; }",
    {
      code: "type Box<T> = T;",
      name: "generic identity alias is not unknown by itself",
    },
    {
      code: "type Box<T> = T;\ntype Payload = Box<string>;",
      name: "generic alias with concrete argument",
    },
    {
      code: "type Box<T> = T;\ntype Payload = Box;",
      name: "generic alias missing a required argument is unresolved",
    },
    {
      code: "type Box<T = unknown> = T | string;\ntype Payload = Box<number>;",
      name: "explicit argument overrides unknown default",
    },
    {
      code: "type Payload = Inner;",
      name: "unresolved reference",
    },
    {
      code: "interface Inner {}\ntype Payload = Inner;",
      name: "interface is not an alias",
    },
    {
      code: 'import type { Inner } from "./inner";\ntype Payload = Inner;',
      name: "imported type",
    },
    {
      code: "namespace Space { export type Inner = string; }\ntype Payload = Space.Inner;",
      name: "qualified names are not resolved",
    },
    {
      code: "type A = B;\ntype B = A;",
      name: "mutually recursive aliases terminate",
    },
    {
      code: "type Loop = Loop;",
      name: "self-recursive alias terminates",
    },
  ],
})
