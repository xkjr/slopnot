import { noKnownValueWideningRule } from "../plugins/no-known-value-widening.js"
import { jsRuleTester, ruleTester, tsxRuleTester } from "./rule-tester.js"

/** Build an expected `widening` error for a target kind and subject description. */
function widening(target, subject, location = {}) {
  return { data: { subject, target }, messageId: "widening", ...location }
}

const binding = (name, location) =>
  widening("unknown", `binding \`${name}\``, location)
const assertion = (target = "unknown", location) =>
  widening(target, "assertion", location)
const argument = (parameter, owner, location) =>
  widening(
    "unknown",
    `argument for parameter \`${parameter}\` of \`${owner}\``,
    location
  )
const returned = (target, owner, location) =>
  widening(target, `return value of \`${owner}\``, location)

ruleTester.run("no-known-value-widening", noKnownValueWideningRule, {
  invalid: [
    // ---- Variable bindings -------------------------------------------------
    {
      code: "const x: unknown = 1;",
      errors: [
        binding("x", { column: 19, endColumn: 20, endLine: 1, line: 1 }),
      ],
      name: "const annotated unknown with literal",
    },
    {
      code: "let x: unknown = 'a';",
      errors: [binding("x")],
      name: "let annotated unknown",
    },
    {
      code: "var x: unknown = null;",
      errors: [binding("x")],
      name: "var annotated unknown with null",
    },
    {
      code: "const x: object = {};",
      errors: [widening("object", "binding `x`")],
      name: "empty object into object",
    },
    {
      code: "const x: object = [];",
      errors: [widening("object", "binding `x`")],
      name: "array into object",
    },
    {
      code: "const x: unknown = `t${a}`;",
      errors: [binding("x")],
      name: "template literal",
    },
    {
      code: "const x: unknown = -1;",
      errors: [binding("x")],
      name: "unary minus",
    },
    {
      code: "const x: unknown = typeof a;",
      errors: [binding("x")],
      name: "typeof unary",
    },
    {
      code: "const x: unknown = void 0;",
      errors: [binding("x")],
      name: "void unary",
    },
    {
      code: "const x: unknown = /re/;",
      errors: [binding("x")],
      name: "regex literal",
    },
    {
      code: "const x: unknown = 1n;",
      errors: [binding("x")],
      name: "bigint literal",
    },
    {
      code: "const x: unknown = true;",
      errors: [binding("x")],
      name: "boolean literal",
    },
    {
      code: "const x: unknown = () => 1;",
      errors: [binding("x")],
      name: "arrow function",
    },
    {
      code: "const x: unknown = function () {};",
      errors: [binding("x")],
      name: "function expression",
    },
    {
      code: "const x: unknown = class {};",
      errors: [binding("x")],
      name: "class expression",
    },
    {
      code: "const x: unknown = new Map();",
      errors: [binding("x")],
      name: "new expression",
    },
    {
      code: "const x: unknown = ({ a: 1 });",
      errors: [binding("x")],
      name: "parenthesized object",
    },
    {
      code: "const x: unknown = { a: 1 } as Foo;",
      errors: [binding("x")],
      name: "as-wrapped object",
    },
    {
      code: "const x: unknown = { a: 1 } satisfies Foo;",
      errors: [binding("x")],
      name: "satisfies-wrapped object",
    },
    {
      code: "const x: unknown = <Foo>{ a: 1 };",
      errors: [binding("x")],
      name: "angle-bracket-wrapped object",
    },
    {
      code: "const x: unknown = [1]!;",
      errors: [binding("x")],
      name: "non-null-wrapped array",
    },
    {
      code: "const a = 1;\nconst x: unknown = a;",
      errors: [binding("x", { column: 19, line: 2 })],
      name: "identifier through stable const",
    },
    {
      code: "const a = { b: 1 };\nconst b = a;\nconst c = (b as Foo)!;\nconst x: unknown = c;",
      errors: [binding("x")],
      name: "identifier through stable const chain with wrappers",
    },
    {
      code: "const x: unknown = a;\nconst a = 1;",
      errors: [binding("x")],
      name: "forward-declared const evidence",
    },
    {
      code: "const { a } = { a: 1 };\nconst x: unknown = a;",
      errors: [binding("x")],
      name: "destructured const takes evidence from its own property",
    },
    {
      code: "const [, { a: b }] = [load(), { a: [1] }];\nconst x: unknown = b;",
      errors: [binding("x")],
      name: "nested destructured const takes evidence from its own element",
    },
    {
      code: "const x: unknown = 1, y: object = {};",
      errors: [binding("x"), widening("object", "binding `y`")],
      name: "multiple declarators",
    },
    {
      code: "function f() { const x: unknown = 1; }",
      errors: [binding("x")],
      name: "nested scope binding",
    },

    // ---- Widening target kinds --------------------------------------------
    {
      code: "const x: { [k: string]: number } = { a: 1 };",
      errors: [widening("open dictionary", "binding `x`")],
      name: "index signature literal",
    },
    {
      code: "const x: { a: number; [k: string]: number } = { a: 1 };",
      errors: [widening("open dictionary", "binding `x`")],
      name: "index signature with members",
    },
    {
      code: "const x: { a: number } = { a: 1 };",
      errors: [widening("anonymous object", "binding `x`")],
      name: "anonymous object literal type",
    },
    {
      code: "const x: { a?: number } = {};",
      errors: [widening("anonymous object", "binding `x`")],
      name: "empty object into anonymous object is not exempt",
    },
    {
      code: "const x: { [K in 'a']: number } = { a: 1 };",
      errors: [widening("open dictionary", "binding `x`")],
      name: "direct mapped type with narrow key",
    },
    {
      code: "const x: { [K in string]: number } = { a: 1 };",
      errors: [widening("open dictionary", "binding `x`")],
      name: "direct mapped type with broad key",
    },
    {
      code: "const x: Readonly<{ a: number }> = { a: 1 };",
      errors: [widening("anonymous object", "binding `x`")],
      name: "Readonly wrapper",
    },
    {
      code: "const x: Partial<{ a: number }> = {};",
      errors: [widening("anonymous object", "binding `x`")],
      name: "Partial wrapper",
    },
    {
      code: "const x: Required<object> = {};",
      errors: [widening("object", "binding `x`")],
      name: "Required wrapper",
    },
    {
      code: "const x: NonNullable<unknown> = 1;",
      errors: [binding("x")],
      name: "NonNullable wrapper",
    },
    {
      code: "const x: Readonly<Partial<Record<string, number>>> = { a: 1 };",
      errors: [widening("open dictionary", "binding `x`")],
      name: "nested wrappers",
    },
    {
      code: "const x: Record<string, number> = { a: 1 };",
      errors: [widening("open dictionary", "binding `x`")],
      name: "Record with string key",
    },
    {
      code: "const x: Record<number, string> = [];",
      errors: [widening("open dictionary", "binding `x`")],
      name: "Record with number key",
    },
    {
      code: "const x: Record<symbol, string> = { a: 1 };",
      errors: [widening("open dictionary", "binding `x`")],
      name: "Record with symbol key",
    },
    {
      code: "const x: Record<PropertyKey, string> = { a: 1 };",
      errors: [widening("open dictionary", "binding `x`")],
      name: "Record with PropertyKey",
    },
    {
      code: "const x: Record<'a' | string, number> = { a: 1 };",
      errors: [widening("open dictionary", "binding `x`")],
      name: "Record with union containing broad key",
    },
    {
      code: "const x: Record = { a: 1 };",
      errors: [widening("open dictionary", "binding `x`")],
      name: "Record without type arguments",
    },
    {
      code: "type Key = string;\nconst x: Record<Key, number> = { a: 1 };",
      errors: [widening("open dictionary", "binding `x`")],
      name: "Record with aliased broad key",
    },
    {
      code: "type Key = Inner;\ntype Inner = 'a' | number;\nconst x: Record<Key, number> = { a: 1 };",
      errors: [widening("open dictionary", "binding `x`")],
      name: "Record with chained aliased broad key",
    },
    {
      code: "type U = unknown;\nconst x: U = 1;",
      errors: [binding("x")],
      name: "alias to unknown",
    },
    {
      code: "type O = object;\nconst x: O = {};",
      errors: [widening("object", "binding `x`")],
      name: "alias to object",
    },
    {
      code: "type D = { [k: string]: number };\nconst x: D = { a: 1 };",
      errors: [widening("open dictionary", "binding `x`")],
      name: "alias to index signature",
    },
    {
      code: "type D = Record<string, number>;\nconst x: D = { a: 1 };",
      errors: [widening("open dictionary", "binding `x`")],
      name: "alias to Record",
    },
    {
      code: "type D = { [K in string]: number };\nconst x: D = { a: 1 };",
      errors: [widening("open dictionary", "binding `x`")],
      name: "alias to broad mapped type",
    },
    {
      code: "type D = Readonly<Record<string, number>>;\nconst x: D = { a: 1 };",
      errors: [widening("open dictionary", "binding `x`")],
      name: "alias to wrapped Record",
    },
    {
      code: "type A = B;\ntype B = unknown;\nconst x: A = 1;",
      errors: [binding("x")],
      name: "alias chain",
    },
    {
      code: "const x: A = 1;\ntype A = unknown;",
      errors: [binding("x")],
      name: "forward-declared alias",
    },
    {
      code: "function f() { type A = object; const x: A = {}; }",
      errors: [widening("object", "binding `x`")],
      name: "alias in nested block",
    },
    {
      code: "type D<T> = Record<string, T>;\nconst x: D<number> = { a: 1 };",
      errors: [widening("generic container", "binding `x`")],
      name: "generic alias to Record",
    },
    {
      code: "type D<T> = { [k: string]: T };\nconst x: D<number> = { a: 1 };",
      errors: [widening("generic container", "binding `x`")],
      name: "generic alias to index signature",
    },
    {
      code: "type D<K> = Record<K, number>;\nconst x: D<string> = { a: 1 };",
      errors: [widening("generic container", "binding `x`")],
      name: "generic alias with broad key argument",
    },
    {
      code: "type D<K> = { [P in K]: number };\nconst x: D<string> = { a: 1 };",
      errors: [widening("generic container", "binding `x`")],
      name: "generic alias mapped over broad key argument",
    },
    {
      code: "type D<T = number> = Record<string, T>;\nconst x: D = { a: 1 };",
      errors: [widening("generic container", "binding `x`")],
      name: "generic alias with default",
    },
    {
      code: "type D<T> = E<T>;\ntype E<T> = Record<string, T>;\nconst x: D<number> = { a: 1 };",
      errors: [widening("generic container", "binding `x`")],
      name: "generic alias chain",
    },
    {
      code: "type D<T> = Readonly<Record<string, T>>;\nconst x: D<number> = { a: 1 };",
      errors: [widening("generic container", "binding `x`")],
      name: "generic alias with wrapper",
    },
    {
      code: "type Record<K, V> = { [k: string]: V };\nconst x: Record<'a', number> = { a: 1 };",
      errors: [widening("generic container", "binding `x`")],
      name: "shadowed Record alias resolves as generic container",
    },

    // ---- Empty object exemption only applies to dictionary accumulators ----
    {
      code: "const x: unknown = {};",
      errors: [binding("x")],
      name: "empty object into unknown",
    },
    {
      code: "const x: object = ({} as {});",
      errors: [widening("object", "binding `x`")],
      name: "wrapped empty object into object",
    },

    // ---- Reassignment of annotated bindings --------------------------------
    {
      code: "let x: unknown;\nx = 1;",
      errors: [binding("x", { column: 4, line: 2 })],
      name: "reassignment of annotated let",
    },
    {
      code: "let x: unknown = 1;\nx = {};",
      errors: [binding("x", { line: 1 }), binding("x", { line: 2 })],
      name: "initializer and reassignment both reported",
    },
    {
      code: "let x: Record<string, number>;\nx = { a: 1 };",
      errors: [widening("open dictionary", "binding `x`")],
      name: "reassignment into dictionary",
    },
    {
      code: "x = 1;\nvar x: unknown;",
      errors: [binding("x")],
      name: "assignment before hoisted var declaration",
    },
    {
      code: "let x: unknown;\nfunction f() { x = [1]; }",
      errors: [binding("x")],
      name: "reassignment in nested function",
    },
    {
      code: "let x: unknown;\nconst a = 1;\nx = a;",
      errors: [binding("x")],
      name: "reassignment with const evidence",
    },
    {
      code: "let x: unknown;\n{ x = 1; }",
      errors: [binding("x")],
      name: "reassignment in nested block",
    },
    {
      code: "let x: unknown;\nx = (1);",
      errors: [binding("x")],
      name: "reassignment with parenthesized literal",
    },

    // ---- Class properties and accessors ------------------------------------
    {
      code: "class A { x: unknown = 1; }",
      errors: [widening("unknown", "property `x`", { column: 23, line: 1 })],
      name: "class property",
    },
    {
      code: "class A { static x: object = {}; }",
      errors: [widening("object", "property `x`")],
      name: "static class property",
    },
    {
      code: "class A { #x: unknown = 1; }",
      errors: [widening("unknown", "property `x`")],
      name: "private class property",
    },
    {
      code: "class A { 'my-key': unknown = 1; }",
      errors: [widening("unknown", "property `my-key`")],
      name: "string-literal property key",
    },
    {
      code: "class A { 1: unknown = 1; }",
      errors: [widening("unknown", "property `1`")],
      name: "numeric-literal property key",
    },
    {
      code: "class A { [key]: unknown = 1; }",
      errors: [widening("unknown", "property `key`")],
      name: "computed property key",
    },
    {
      code: "class A { [a.b]: unknown = 1; }",
      errors: [widening("unknown", "property `a.b`")],
      name: "computed member property key",
    },
    {
      code: "class A { accessor x: Record<string, number> = { a: 1 }; }",
      errors: [widening("open dictionary", "property `x`")],
      name: "accessor property",
    },
    {
      code: "const A = class { x: { a: number } = { a: 1 }; };",
      errors: [widening("anonymous object", "property `x`")],
      name: "class expression property",
    },
    {
      code: "type D = Record<string, number>;\nclass A { x: D = { a: 1 }; }",
      errors: [widening("open dictionary", "property `x`")],
      name: "class property with alias",
    },

    // ---- Return statements and arrow bodies --------------------------------
    {
      code: "function f(): unknown { return 1; }",
      errors: [returned("unknown", "f", { column: 31, line: 1 })],
      name: "function declaration return",
    },
    {
      code: "const g = function (): object { return {}; };",
      errors: [returned("object", "g")],
      name: "function expression named by variable",
    },
    {
      code: "const g = function h(): object { return {}; };",
      errors: [returned("object", "h")],
      name: "named function expression prefers own name",
    },
    {
      code: "const f = (): unknown => 1;",
      errors: [returned("unknown", "f", { column: 25, line: 1 })],
      name: "arrow expression body",
    },
    {
      code: "const f = (): { a: number } => ({ a: 1 });",
      errors: [returned("anonymous object", "f")],
      name: "arrow parenthesized object body",
    },
    {
      code: "const f = (): unknown => { return 1; };",
      errors: [returned("unknown", "f")],
      name: "arrow block body return",
    },
    {
      code: "class A { m(): unknown { return 1; } }",
      errors: [returned("unknown", "m")],
      name: "class method",
    },
    {
      code: "class A { #m(): unknown { return 1; } }",
      errors: [returned("unknown", "m")],
      name: "private class method",
    },
    {
      code: "class A { 'm-n'(): unknown { return 1; } }",
      errors: [returned("unknown", "m-n")],
      name: "string-keyed class method",
    },
    {
      code: "class A { [k](): unknown { return 1; } }",
      errors: [returned("unknown", "k")],
      name: "computed class method",
    },
    {
      code: "class A { get v(): unknown { return 1; } }",
      errors: [returned("unknown", "v")],
      name: "class getter",
    },
    {
      code: "class A { static s(): unknown { return 1; } }",
      errors: [returned("unknown", "s")],
      name: "static method",
    },
    {
      code: "const o = { m(): unknown { return 1; } };",
      // Current behavior: object-literal methods are not named, unlike class methods.
      errors: [returned("unknown", "anonymous function")],
      name: "object literal method is anonymous",
    },
    {
      code: "const o = { m: (): unknown => 1 };",
      errors: [returned("unknown", "anonymous function")],
      name: "arrow property is anonymous",
    },
    {
      code: "call((): unknown => 1);",
      errors: [returned("unknown", "anonymous function")],
      name: "arrow argument is anonymous",
    },
    {
      code: "export default function (): unknown { return 1; }",
      errors: [returned("unknown", "anonymous function")],
      name: "anonymous default export",
    },
    {
      code: "const { f } = { f: (): unknown => 1 };",
      errors: [returned("unknown", "anonymous function")],
      name: "arrow inside destructured initializer is anonymous",
    },
    {
      code: "function f(): unknown { if (a) { return 1; } return 2; }",
      errors: [returned("unknown", "f"), returned("unknown", "f")],
      name: "multiple returns",
    },
    {
      code: "function f() { return (): unknown => 1; }",
      errors: [returned("unknown", "anonymous function")],
      name: "annotated inner arrow inside unannotated function",
    },
    {
      code: "function f(): unknown { const o = 1; return o; }",
      errors: [returned("unknown", "f")],
      name: "return const identifier evidence",
    },
    {
      code: "type R = Record<string, number>;\nfunction f(): R { return { a: 1 }; }",
      errors: [returned("open dictionary", "f")],
      name: "return through alias",
    },

    // ---- Assertions ---------------------------------------------------------
    {
      code: "1 as unknown;",
      errors: [assertion("unknown", { column: 0, endColumn: 1, line: 1 })],
      name: "literal as unknown",
    },
    {
      code: "<unknown>1;",
      errors: [assertion()],
      name: "angle-bracket assertion",
    },
    {
      code: "({ a: 1 }) as object;",
      errors: [assertion("object")],
      name: "object as object",
    },
    {
      code: "({ a: 1 }) as Record<string, unknown>;",
      errors: [assertion("open dictionary")],
      name: "object as Record",
    },
    {
      code: "({ a: 1 }) as { a: number };",
      errors: [assertion("anonymous object")],
      name: "object as anonymous object",
    },
    {
      code: "({ a: 1 }) as unknown as { a: number };",
      errors: [
        assertion("anonymous object", { column: 0, endColumn: 21, line: 1 }),
      ],
      name: "nested assertion reports only outer",
    },
    {
      code: "<{ a: number }><unknown>{ a: 1 };",
      errors: [assertion("anonymous object")],
      name: "nested angle-bracket assertions report only outer",
    },
    {
      code: "(({ a: 1 } as unknown)) as { a: number };",
      errors: [assertion("anonymous object")],
      name: "parenthesized nested assertion reports only outer",
    },
    {
      code: "({ a: 1 } as unknown)! as { a: number };",
      errors: [assertion("anonymous object"), assertion("unknown")],
      name: "non-null between assertions does not suppress inner",
    },
    {
      code: "({ a: 1 } as unknown) satisfies Foo;",
      errors: [assertion("unknown")],
      name: "assertion inside satisfies is still checked",
    },
    {
      code: "(1 satisfies number) as unknown;",
      errors: [assertion()],
      name: "satisfies inside assertion",
    },
    {
      code: "const a = [1];\na as unknown;",
      errors: [assertion()],
      name: "assertion of const identifier",
    },
    {
      code: "type D<T> = Record<string, T>;\n({ a: 1 }) as D<number>;",
      errors: [assertion("generic container")],
      name: "assertion to generic container",
    },
    {
      code: "const x = { a: 1 } as unknown;",
      errors: [assertion()],
      name: "assertion inside unannotated binding",
    },
    {
      code: "const x: unknown = 1 as unknown;",
      errors: [binding("x"), assertion()],
      name: "binding and assertion both reported",
    },

    // ---- Type-predicate call arguments -------------------------------------
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(1);",
      errors: [argument("x", "isFoo", { column: 6, endColumn: 7, line: 2 })],
      name: "function declaration predicate",
    },
    {
      code: "isFoo({});\nfunction isFoo(x: unknown): x is Foo { return true; }",
      errors: [argument("x", "isFoo")],
      name: "predicate called before hoisted declaration",
    },
    {
      code: "function isFoo(x: unknown): asserts x is Foo {}\nisFoo([]);",
      errors: [argument("x", "isFoo")],
      name: "asserts predicate",
    },
    {
      code: "function isFoo(x: unknown): asserts x {}\nisFoo(1);",
      errors: [argument("x", "isFoo")],
      name: "bare asserts predicate",
    },
    {
      code: "declare function isFoo(x: unknown): x is Foo;\nisFoo(1);",
      errors: [argument("x", "isFoo")],
      name: "declared predicate function",
    },
    {
      code: "const isFoo = (x: unknown): x is Foo => true;\nisFoo(1);",
      errors: [argument("x", "isFoo")],
      name: "const arrow predicate",
    },
    {
      code: "const isFoo = function (x: unknown): x is Foo { return true; };\nisFoo(1);",
      errors: [argument("x", "isFoo")],
      name: "const function expression predicate",
    },
    {
      code: "const check = function isFoo(x: unknown): x is Foo { return true; };\ncheck(1);",
      errors: [argument("x", "isFoo")],
      name: "named function expression predicate uses own name",
    },
    {
      code: "const isFoo = ((x: unknown): x is Foo => true) as Guard;\nisFoo(1);",
      // Current behavior: the call is tracked, but the wrapped function is not named after its variable.
      errors: [argument("x", "anonymous function")],
      name: "wrapped const arrow predicate",
    },
    {
      code: "let isFoo = (x: unknown): x is Foo => true;\nisFoo(1);",
      errors: [argument("x", "isFoo")],
      name: "let arrow predicate",
    },
    {
      code: "((x: unknown): x is Foo => true)(1);",
      errors: [argument("x", "anonymous function")],
      name: "inline arrow IIFE predicate",
    },
    {
      code: "(function isFoo(x: unknown): x is Foo { return true; })(1);",
      errors: [argument("x", "isFoo")],
      name: "inline named function IIFE predicate",
    },
    {
      code: "(<Guard>((x: unknown): x is Foo => true))(1);",
      errors: [argument("x", "anonymous function")],
      name: "inline asserted IIFE predicate",
    },
    {
      code: "function isFoo(a: string, b: unknown): b is Foo { return true; }\nisFoo(x, 1);",
      errors: [argument("b", "isFoo", { column: 9, line: 2 })],
      name: "predicate parameter index matching",
    },
    {
      code: "function isFoo(x: unknown | undefined): x is Foo { return true; }\nisFoo(1);",
      errors: [argument("x", "isFoo")],
      name: "union param type containing unknown",
    },
    {
      code: "function isFoo(x: string | (unknown)): x is Foo { return true; }\nisFoo(1);",
      errors: [argument("x", "isFoo")],
      name: "parenthesized unknown in union param type",
    },
    {
      code: "function isFoo(x: unknown = 0): x is Foo { return true; }\nisFoo(1);",
      errors: [argument("x", "isFoo")],
      name: "defaulted predicate parameter",
    },
    {
      code: "function isFoo(x?: unknown): x is Foo { return true; }\nisFoo(1);",
      errors: [argument("x", "isFoo")],
      name: "optional predicate parameter",
    },
    {
      code: "isFoo((((1))));\nfunction isFoo(x: unknown): x is Foo { return true; }",
      errors: [argument("x", "isFoo")],
      name: "parenthesized literal argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\n(isFoo)(1);",
      errors: [argument("x", "isFoo")],
      name: "parenthesized predicate callee",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo!(1);",
      errors: [argument("x", "isFoo")],
      name: "non-null predicate callee",
    },
    // Informative argument evidence
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(v as Bar);",
      errors: [argument("x", "isFoo")],
      name: "as-asserted argument with informative type",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(<Bar>v);",
      errors: [argument("x", "isFoo")],
      name: "angle-asserted argument with informative type",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo((v as string)!);",
      errors: [argument("x", "isFoo")],
      name: "non-null wrapped asserted argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo({ a: 1 } satisfies Bar);",
      errors: [argument("x", "isFoo")],
      name: "satisfies-wrapped object argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(v as Bar satisfies unknown);",
      errors: [argument("x", "isFoo")],
      name: "satisfies delegates to inner informative assertion",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nfunction get(): Bar { return b; }\nisFoo(get());",
      errors: [argument("x", "isFoo")],
      name: "call to local function with informative return type",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nconst get = (): Bar => b;\nisFoo(get());",
      errors: [argument("x", "isFoo")],
      name: "call to local arrow with informative return type",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(((): Bar => b)());",
      errors: [argument("x", "isFoo")],
      name: "call to inline arrow with informative return type",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nconst v: Bar = get();\nisFoo(v);",
      errors: [argument("x", "isFoo")],
      name: "annotated const argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nlet v: string = get();\nv = other();\nisFoo(v);",
      errors: [argument("x", "isFoo")],
      name: "annotated reassigned let argument still informative",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nfunction f(p: Bar) { return isFoo(p); }",
      errors: [argument("x", "isFoo")],
      name: "annotated parameter argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nfunction f(p: Bar = b) { return isFoo(p); }",
      errors: [argument("x", "isFoo")],
      name: "annotated defaulted parameter argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nfunction f(...p: Bar[]) { return isFoo(p); }",
      errors: [argument("x", "isFoo")],
      name: "annotated rest parameter argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nclass A { constructor(private p: Bar) { isFoo(p); } }",
      errors: [argument("x", "isFoo")],
      name: "annotated parameter property argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nconst a = 1;\nconst b = a;\nisFoo(b);",
      errors: [argument("x", "isFoo")],
      name: "stable const chain argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nconst a = v as Bar;\nisFoo(a);",
      errors: [argument("x", "isFoo")],
      name: "stable const initialized with informative assertion",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nconst a: Bar | null = v;\nisFoo(a);",
      errors: [argument("x", "isFoo")],
      name: "annotated union without unsafe member",
    },
    {
      code: "type Box<T> = T;\nfunction isFoo(x: unknown): x is Foo { return true; }\nisFoo(v as Box<string>);",
      errors: [argument("x", "isFoo")],
      name: "alias resolving to informative type",
    },
    {
      code: "interface Bar { a: number }\nfunction isFoo(x: unknown): x is Foo { return true; }\nisFoo(v as Bar);",
      errors: [argument("x", "isFoo")],
      name: "non-empty interface is informative",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(v as { a?: number });",
      errors: [argument("x", "isFoo")],
      name: "non-empty literal type is informative",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(v as (string | unknown) & number);",
      errors: [argument("x", "isFoo")],
      name: "intersection with safe member is informative",
    },
    {
      code: "function isFoo(...x: unknown): x is Foo { return true; }\nisFoo(1);",
      errors: [argument("x", "isFoo")],
      name: "rest predicate parameter annotated unknown",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo({ a: 1 } as unknown);",
      errors: [assertion("unknown", { column: 6 })],
      name: "uninformative assertion hides object evidence from predicate check",
    },
    {
      code: "interface E {}\ninterface E {}\nfunction isFoo(x: unknown): x is Foo { return true; }\nisFoo(v as E);",
      // Current behavior: merged empty interfaces are ambiguous, so they count as informative.
      errors: [argument("x", "isFoo")],
      name: "merged empty interfaces are treated as informative",
    },
    {
      code: "function f(): unknown { return function () { return 1; }; }",
      errors: [returned("unknown", "f")],
      name: "returned function expression is evidence",
    },
    {
      code: "const x: { a?: never } = {};",
      errors: [widening("anonymous object", "binding `x`")],
      name: "effectively empty literal is still an anonymous object target",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(1);\nisFoo(2);",
      errors: [
        argument("x", "isFoo", { line: 2 }),
        argument("x", "isFoo", { line: 3 }),
      ],
      name: "every call is reported",
    },
  ],
  valid: [
    // ---- Variable bindings: no evidence or no widening target --------------
    "const x = 1;",
    "const x: string = 'a';",
    "const x: number[] = [];",
    "const x: unknown[] = [];",
    "const x: readonly unknown[] = [];",
    "const x: Foo = { a: 1 };",
    "const x: unknown | string = 1;",
    "const x: {} = { a: 1 };",
    "declare const x: unknown;",
    "let x: unknown;",
    "const x: unknown = a;",
    "const x: unknown = a.b;",
    "const x: unknown = f();",
    "const x: unknown = a + 1;",
    "const x: unknown = a ? 1 : 2;",
    "const x: unknown = undefined;",
    "const x: unknown = this;",
    "const x: unknown = await p;",
    "const x: unknown = tag`t`;",
    "const x: unknown = a as Foo;",
    {
      code: "let a = 1;\nconst x: unknown = a;",
      name: "let source is not evidence",
    },
    {
      code: "var a = 1;\nconst x: unknown = a;",
      name: "var source is not evidence",
    },
    {
      code: "const a = 1;\na = 2;\nconst x: unknown = a;",
      name: "reassigned const is not evidence",
    },
    {
      code: "const a = 1;\na++;\nconst x: unknown = a;",
      name: "updated const is not evidence",
    },
    {
      code: "const a = b;\nconst b = a;\nconst x: unknown = a;",
      name: "const cycle terminates",
    },
    {
      code: "const a = f();\nconst x: unknown = a;",
      name: "const with call initializer",
    },
    {
      code: "function f(a) { const x: unknown = a; }",
      name: "parameter is not evidence",
    },
    {
      code: "function a() {}\nconst x: unknown = a;",
      name: "function declaration identifier is not evidence",
    },
    {
      code: "class a {}\nconst x: unknown = a;",
      name: "class declaration identifier is not evidence",
    },
    {
      code: "import a from 'a';\nconst x: unknown = a;",
      name: "import is not evidence",
    },
    {
      code: "for (const a of [1]) { const x: unknown = a; }",
      name: "for-of const has no initializer",
    },
    {
      code: "const { x }: { x: unknown } = { x: 1 };",
      name: "destructured annotated declarator is skipped",
    },
    {
      code: "const { a } = { a: load() };\nconst x: unknown = a;",
      name: "destructured call result is not evidence",
    },
    {
      code: "const { a } = load();\nconst x: unknown = a;",
      name: "destructured non-literal initializer is not evidence",
    },
    {
      code: "const { a = 1 } = { a: load() };\nconst x: unknown = a;",
      name: "destructured binding with a default is not evidence",
    },
    {
      code: "const { a } = { a: 1, ...load() };\nconst x: unknown = a;",
      name: "destructured property next to a spread is not evidence",
    },
    {
      code: "const [, a] = [1, load()];\nconst x: unknown = a;",
      name: "array-destructured call result is not evidence",
    },
    {
      code: "const { ...rest } = { a: 1 };\nconst x: unknown = rest;",
      name: "rest binding is not evidence",
    },
    {
      code: "const { length } = (x: unknown): x is Foo => true;\nlength(1);",
      name: "destructured property of a predicate is not the predicate",
    },

    // ---- Non-widening targets ----------------------------------------------
    "const x: {} = {};",
    "const x: Record<'a', number> = { a: 1 };",
    "const x: Record<'a' | 'b', number> = { a: 1, b: 2 };",
    "const x: Record<Key, number> = { a: 1 };",
    {
      code: "type Key = 'a';\nconst x: Record<Key, number> = { a: 1 };",
      name: "Record with aliased narrow key",
    },
    {
      code: "type K = L;\ntype L = K;\nconst x: Record<K, number> = { a: 1 };",
      name: "recursive key aliases terminate",
    },
    {
      code: "type K<T> = string;\nconst x: Record<K<1>, number> = { a: 1 };",
      name: "generic key alias is not broad",
    },
    "const x: Readonly = {};",
    "const x: Readonly<string> = 'a';",
    "const x: Partial<Foo> = {};",
    "const x: Map<string, number> = new Map();",
    "const x: Array<unknown> = [];",
    "const x: Promise<unknown> = p;",
    "const x: A.B = {};",
    "const x: typeof y = {};",
    "const x: (() => unknown) = () => 1;",
    "const x: [unknown] = [1];",
    "const x: 'a' = 'a';",
    {
      code: "interface I { [k: string]: number }\nconst x: I = { a: 1 };",
      name: "interface is not a widening target",
    },
    {
      code: "interface Readonly<T> {}\nconst x: Readonly<unknown> = 1;",
      name: "shadowed Readonly interface",
    },
    {
      code: "class Partial<T> {}\nconst x: Partial<unknown> = 1;",
      name: "shadowed Partial class",
    },
    {
      code: "import { Record } from 'r';\nconst x: Record<string, number> = { a: 1 };",
      name: "imported Record",
    },
    {
      code: "function f<Record>() { const x: Record = { a: 1 }; }",
      name: "Record shadowed by type parameter",
    },
    {
      code: "type A = { a: number };\nconst x: A = { a: 1 };",
      name: "alias to anonymous object is not reported",
    },
    { code: "type A = {};\nconst x: A = {};", name: "alias to empty literal" },
    { code: "type A = string;\nconst x: A = 'a';", name: "alias to primitive" },
    {
      code: "type A = unknown | string;\nconst x: A = 1;",
      name: "alias to union",
    },
    {
      code: "type D = { [K in 'a']: number };\nconst x: D = { a: 1 };",
      name: "alias to narrow mapped type",
    },
    {
      code: "type D = Record<'a', number>;\nconst x: D = { a: 1 };",
      name: "alias to narrow Record",
    },
    {
      code: "type A = B;\ntype B = A;\nconst x: A = 1;",
      name: "recursive aliases terminate",
    },
    {
      code: "type A = A;\nconst x: A = 1;",
      name: "self-recursive alias terminates",
    },
    {
      code: "type A = Foo;\nconst x: A = 1;",
      name: "alias to unbound reference",
    },
    {
      code: "{ type A = unknown; }\nconst x: A = 1;",
      name: "alias declared in inner block is not visible",
    },
    {
      code: "type Box<T> = { value: T };\nconst x: Box<number> = { value: 1 };",
      name: "generic alias to anonymous object",
    },
    {
      code: "type U<T> = unknown;\nconst x: U<number> = 1;",
      // Current behavior: generic aliases are only reported when they resolve to an open dictionary.
      name: "generic alias to unknown",
    },
    {
      code: "type D<T> = Record<string, T>;\nconst x: D = { a: 1 };",
      name: "generic alias missing required argument",
    },
    {
      code: "type D<K> = Record<K, number>;\nconst x: D<'a'> = { a: 1 };",
      name: "generic alias with narrow key argument",
    },
    {
      code: "type D<K> = { [P in K]: number };\nconst x: D<'a'> = { a: 1 };",
      name: "generic alias mapped over narrow key argument",
    },
    {
      code: "type D<T> = D<T>;\nconst x: D<number> = { a: 1 };",
      name: "self-recursive generic alias terminates",
    },

    // ---- Empty object exemption for dictionary accumulators ----------------
    "const x: Record<string, number> = {};",
    "const x: { [k: string]: number } = {};",
    "const x: { [K in string]: number } = {};",
    "const x: Record<string, number> = ({});",
    "const x: Record<string, number> = {} as Foo;",
    "const x: Record<string, number> = {} satisfies Foo;",
    "const x: Record<string, number> = {}!;",
    "const x: Readonly<Record<string, number>> = {};",
    {
      code: "type D<T> = Record<string, T>;\nconst x: D<number> = {};",
      name: "empty object into generic container",
    },
    {
      code: "let x: Record<string, number>;\nx = {};",
      name: "empty object reassigned into dictionary",
    },
    "class A { x: Record<string, number> = {}; }",
    "function f(): Record<string, number> { return {}; }",

    // ---- Reassignment -------------------------------------------------------
    { code: "let x;\nx = 1;", name: "unannotated binding" },
    { code: "let x: string;\nx = 1;", name: "annotated non-widening binding" },
    { code: "let x: unknown;\nx += 1;", name: "compound assignment" },
    { code: "let x: unknown;\nx = a;", name: "reassignment without evidence" },
    { code: "let x: unknown;\nobj.x = 1;", name: "member assignment" },
    { code: "let x: unknown;\n[x] = [1];", name: "destructuring assignment" },
    {
      code: "let x: unknown;\n{ let x; x = 1; }",
      name: "shadowing unannotated binding",
    },
    {
      code: "let x: unknown;\nfunction f(x) { x = 1; }",
      name: "shadowing parameter",
    },
    {
      code: "var x: unknown;\nvar x: unknown;\nx = 1;",
      name: "redeclared binding has multiple definitions",
    },
    { code: "y = 1;\nlet x: unknown;", name: "unannotated global assignment" },

    // ---- Class properties ---------------------------------------------------
    "class A { x = 1; }",
    "class A { x: unknown; }",
    "class A { declare x: unknown; }",
    "abstract class A { abstract x: unknown; }",
    "class A { x: string = 'a'; }",
    "class A { x: unknown = a; }",
    "class A { accessor x: unknown; }",

    // ---- Returns ------------------------------------------------------------
    "function f() { return 1; }",
    "function f(): string { return 'a'; }",
    "function f(): unknown { return; }",
    "function f(): unknown { return a; }",
    "function f(): Promise<unknown> { return p; }",
    "async function f(): Promise<object> { return {}; }",
    "function f(x: unknown): x is string { return true; }",
    "const f = () => 1;",
    "const f = (): string => 'a';",
    "const f = (): unknown => a;",
    "function f(): unknown { const g = () => { return 1; }; return a; }",
    "class A { m() { return 1; } }",
    "class A { constructor() { return {}; } }",
    "return 1;",

    // ---- Assertions ---------------------------------------------------------
    "a as unknown;",
    "f() as object;",
    "1 as const;",
    "({ a: 1 }) as Foo;",
    "({ a: 1 }) as {};",
    "({ a: 1 }) as unknown as Foo;",
    "<Foo><unknown>{ a: 1 };",
    "({ a: 1 }) as unknown as Record<'a', number>;",
    "({}) as Record<string, number>;",
    "({}) as { [k: string]: number };",
    {
      code: "type D<T> = Record<string, T>;\n({}) as D<number>;",
      name: "empty object asserted into generic container",
    },
    "1 satisfies unknown;",
    "({ a: 1 }) satisfies Record<string, number>;",
    "let a = 1;\na as unknown;",
    "a! as unknown;",

    // ---- Type-predicate calls ----------------------------------------------
    { code: "isFoo(1);", name: "unknown function" },
    {
      code: "import { isFoo } from 'foo';\nisFoo(1);",
      name: "imported predicate",
    },
    {
      code: "function isFoo(x: unknown): boolean { return true; }\nisFoo(1);",
      name: "non-predicate function",
    },
    {
      code: "function isFoo(x: unknown) { return true; }\nisFoo(1);",
      name: "function without return type",
    },
    {
      code: "function isFoo(x: string): x is 'a' { return true; }\nisFoo('a');",
      name: "non-unknown param type",
    },
    {
      code: "function isFoo(x: unknown[]): x is Foo[] { return true; }\nisFoo([]);",
      name: "unknown array param type",
    },
    {
      code: "function isFoo(x): x is Foo { return true; }\nisFoo(1);",
      name: "unannotated predicate param",
    },
    {
      code: "function isFoo(x: unknown & {}): x is Foo { return true; }\nisFoo(1);",
      name: "intersection param type is not unknown",
    },
    {
      code: "function isFoo(a: string, b: unknown): b is Foo { return true; }\nisFoo(1);",
      name: "missing predicate argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(...[1]);",
      name: "spread predicate argument",
    },
    {
      code: "function isFoo(a: unknown, b: unknown): b is Foo { return true; }\nisFoo(1, v);",
      name: "only subject parameter is checked",
    },
    {
      code: "function isFoo(x: unknown): y is Foo { return true; }\nisFoo(1);",
      name: "predicate names no parameter",
    },
    {
      code: "class A { isFoo(x: unknown): this is Foo { return true; } }\nisFoo(1);",
      name: "this predicate",
    },
    {
      code: "const o = { isFoo(x: unknown): x is Foo { return true; } };\no.isFoo(1);",
      name: "member call predicate",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nnew isFoo(1);",
      name: "new expression is not a call",
    },
    {
      code: "function isFoo(x: unknown): x is Foo;\nfunction isFoo(x: unknown) { return true; }\nisFoo(1);",
      name: "overloaded predicate has multiple definitions",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nfunction f(isFoo) { isFoo(1); }",
      name: "shadowed predicate name by parameter",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nfunction f() { const isFoo = g; isFoo(1); }",
      name: "shadowed predicate name by non-function const",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nfunction f() { function isFoo(x: unknown) { return true; } isFoo(1); }",
      name: "shadowed predicate name by non-predicate function",
    },
    {
      code: "const isFoo = guards.isFoo;\nisFoo(1);",
      name: "non-function initializer",
    },
    {
      code: "const [isFoo] = [(x: unknown): x is Foo => true];\nisFoo(1);",
      name: "array-destructured predicate is not tracked",
    },
    {
      code: "let isFoo;\nisFoo = (x: unknown): x is Foo => true;\nisFoo(1);",
      name: "assigned predicate is not tracked",
    },
    {
      code: "type G = (x: unknown) => x is Foo;\ndeclare const isFoo: G;\nisFoo(1);",
      name: "predicate in type only",
    },
    {
      code: "const isFoo = (x: unknown): x is Foo => true;\nconst alias = isFoo;\nalias(1);",
      name: "aliased predicate is not followed",
    },
    // Uninformative argument evidence
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(v);",
      name: "unresolved identifier argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(v.a);",
      name: "member argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(v as unknown);",
      name: "as unknown argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(<unknown>v);",
      name: "angle unknown argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(v as any);",
      name: "as any argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(v as object);",
      name: "as object argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(v as {});",
      name: "as empty literal argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(v as { a?: never });",
      name: "as effectively empty literal argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(v as string | unknown);",
      name: "as union with unknown argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(v as unknown & object);",
      name: "as all-unsafe intersection argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(v as string & any);",
      name: "as intersection with any argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(v as Readonly<unknown>);",
      name: "as wrapped unknown argument",
    },
    {
      code: "type U = unknown;\nfunction isFoo(x: unknown): x is Foo { return true; }\nisFoo(v as U);",
      name: "as alias to unknown argument",
    },
    {
      code: "type Box<T> = T;\nfunction isFoo(x: unknown): x is Foo { return true; }\nisFoo(v as Box<unknown>);",
      name: "as generic alias substituting unknown",
    },
    {
      code: "interface E {}\nfunction isFoo(x: unknown): x is Foo { return true; }\nisFoo(v as E);",
      name: "as empty interface argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(v satisfies Bar);",
      name: "satisfies without inner evidence",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(get());",
      name: "call to unknown function",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nfunction get() { return 1; }\nisFoo(get());",
      name: "call to local function without return type",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nfunction get(): unknown { return a; }\nisFoo(get());",
      name: "call to local function returning unknown",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(a.get());",
      name: "member call argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nconst v: unknown = get();\nisFoo(v);",
      name: "annotated unknown const argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nlet v = 1;\nisFoo(v);",
      name: "unannotated let argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nconst v = 1;\nv = 2;\nisFoo(v);",
      name: "reassigned const argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nconst a = b;\nconst b = a;\nisFoo(a);",
      name: "const cycle argument terminates",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nconst v = get();\nisFoo(v);",
      name: "const initialized with unknown call",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nfunction f(p) { return isFoo(p); }",
      name: "unannotated parameter argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nfunction f(p: unknown) { return isFoo(p); }",
      name: "unknown parameter argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nfunction f({ p }: { p: Bar }) { return isFoo(p); }",
      name: "destructured parameter argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nconst { p }: { p: Bar } = o;\nisFoo(p);",
      name: "destructured annotated const argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nfunction v() {}\nisFoo(v);",
      name: "function declaration argument",
    },
    {
      code: "function isFoo(x: unknown): x is Foo { return true; }\nisFoo(a + b);",
      name: "binary argument",
    },
  ],
})

tsxRuleTester.run("no-known-value-widening (tsx)", noKnownValueWideningRule, {
  invalid: [
    {
      code: "const x: unknown = <div />;\nconst y: object = { a: 1 };",
      errors: [widening("object", "binding `y`")],
      name: "JSX is not known evidence",
    },
  ],
  valid: ["const x: unknown = <div />;"],
})

jsRuleTester.run("no-known-value-widening (js)", noKnownValueWideningRule, {
  invalid: [],
  valid: [
    "const x = 1;\nlet y = {};\ny = [];",
    "function f() { return {}; }",
    "class A { x = 1; }",
  ],
})
