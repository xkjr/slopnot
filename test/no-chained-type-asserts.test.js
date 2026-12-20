import { noChainedTypeAssertsRule } from "../plugins/no-chained-type-asserts.js"
import { ruleTester } from "./rule-tester.js"

const chained = { messageId: "chained" }

ruleTester.run("no-chained-type-asserts", noChainedTypeAssertsRule, {
  invalid: [
    {
      code: "const x = value as unknown as Foo;",
      errors: [{ column: 10, endColumn: 33, endLine: 1, line: 1, ...chained }],
      name: "as/as chain",
    },
    {
      code: "const x = <Foo><unknown>value;",
      errors: [{ column: 10, endColumn: 29, line: 1, ...chained }],
      name: "angle-bracket/angle-bracket chain",
    },
    {
      code: "const x = <Foo>(value as unknown);",
      errors: [chained],
      name: "angle-bracket outer, as inner",
    },
    {
      code: "const x = (<unknown>value) as Foo;",
      errors: [chained],
      name: "as outer, angle-bracket inner",
    },
    {
      code: "const x = (value as unknown) as Foo;",
      errors: [chained],
      name: "parenthesized inner assertion",
    },
    {
      code: "const x = ((value as unknown)) as Foo;",
      errors: [chained],
      name: "doubly parenthesized inner assertion",
    },
    {
      code: "const x = ((value as unknown) as Foo);",
      errors: [chained],
      name: "parenthesized whole chain",
    },
    {
      code: "const x = value as unknown as Bar as Foo;",
      errors: [{ column: 10, endColumn: 40, ...chained }],
      name: "triple chain reported once",
    },
    {
      code: "const x = value as const as Foo;",
      errors: [chained],
      name: "non-const outer over const inner",
    },
    {
      code: "const x = value as Foo as const;",
      errors: [chained],
      name: "const outer over non-const inner",
    },
    {
      code: "const x = value as const as Foo as const;",
      errors: [chained],
      name: "mixed const and non-const reported once at outermost",
    },
    {
      code: "const x = <const>(value as Foo);",
      errors: [chained],
      name: "angle-bracket const over non-const as",
    },
    {
      code: "fn((value as unknown) as Foo);",
      errors: [chained],
      name: "chain inside call argument",
    },
    {
      code: "const x = { a: value as unknown as Foo };",
      errors: [chained],
      name: "chain inside object property",
    },
    {
      code: "const x = (a as unknown as Foo).b;",
      errors: [chained],
      name: "chain as member object",
    },
    {
      code: "const x = (a as unknown as Foo)! as Bar;",
      errors: [{ column: 10, endColumn: 39, ...chained }],
      name: "non-null assertion does not split the chain",
    },
    {
      code: "const x = (a as Foo)! as Bar;",
      errors: [chained],
      name: "non-null assertion between assertions",
    },
    {
      code: "const x = (a as Foo satisfies Bar) as Baz;",
      errors: [chained],
      name: "satisfies between assertions",
    },
  ],
  valid: [
    "const x = value as Foo;",
    "const x = <Foo>value;",
    "const x = value as const;",
    { code: "const x = value as const as const;", name: "const-only chain" },
    {
      code: "const x = <const>(value as const);",
      name: "const-only angle-bracket mix",
    },
    {
      code: "const x = (value as const) as const;",
      name: "parenthesized const-only chain",
    },
    {
      code: "const x = foo(value as Foo) as Bar;",
      name: "as inside call argument of as",
    },
    {
      code: "const x = (a as Foo).b as Bar;",
      name: "as inside member access of as",
    },
    {
      code: "const x = [value as Foo] as Bar;",
      name: "as inside array element of as",
    },
    {
      code: "const x = (a as Foo) + (b as Bar);",
      name: "sibling assertions in binary expression",
    },
    {
      code: "const x = (a! satisfies Foo) as Bar;",
      name: "single assertion over non-null and satisfies",
    },
    {
      code: "const x = (value satisfies Foo) as Bar;",
      name: "satisfies is not an assertion",
    },
    {
      code: "const x = value! as Foo;",
      name: "non-null then as",
    },
    {
      code: "const x = (value as Foo)!;",
      name: "as then non-null",
    },
    {
      code: "const x = value as Foo.const;",
      name: "qualified name ending in const is a plain assertion",
    },
  ],
})
