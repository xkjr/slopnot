import { noWidenThenAssertRule } from "../plugins/no-wide-then-assert.js"
import { ruleTester } from "./rule-tester.js"

const widened = (name = "x") => ({
  data: { name },
  messageId: "widenThenAssert",
})

/** Each broad annotation must be reported when asserted back to `{ a: number }`. */
const broadAnnotations = [
  "unknown",
  "any",
  "(unknown)",
  "object",
  "Record<string, unknown>",
  "Record<number, any>",
  "Record<symbol, unknown>",
  "Record<PropertyKey, unknown>",
  "Record<string | number, unknown>",
  "Record<string | number | symbol, any>",
  "Record<(string), (unknown)>",
  "Readonly<Record<string, unknown>>",
  "Readonly<Readonly<Record<PropertyKey, any>>>",
  "{ [key: string]: unknown }",
  "{ [key: number]: any }",
  "{ readonly [key: string | symbol]: unknown }",
]

/** Annotations that are not broad, so the binding is never a widening. */
const nonBroadAnnotations = [
  "string",
  "{}",
  "Object",
  "Record<string, string>",
  'Record<"a" | "b", unknown>',
  "Record<string | 1, unknown>",
  "Record<string>",
  "Record",
  "Readonly<Record<string, number>>",
  "Readonly",
  "NS.Record<string, unknown>",
  "Partial<Record<string, unknown>>",
  "{ [key: string]: string }",
  "{ [key: string]: unknown; a: number }",
  "{ a: unknown }",
  "{ [K in string]: unknown }",
  "unknown[]",
  "unknown | undefined",
]

ruleTester.run("no-wide-then-assert", noWidenThenAssertRule, {
  invalid: [
    ...broadAnnotations.map((type) => ({
      code: `const x: ${type} = { a: 1 };\nconst y = x as { a: number };`,
      errors: [widened()],
      name: `broad annotation ${type}`,
    })),

    // Report location and message data.
    {
      code: 'const value: unknown = "a";\nconst y = value as string;',
      errors: [
        {
          column: 10,
          endColumn: 25,
          endLine: 2,
          line: 2,
          ...widened("value"),
        },
      ],
      name: "reports the assertion node with the binding name",
    },
    {
      code: 'const x: unknown = "a";\nconst y = <string>x;',
      errors: [{ column: 10, endColumn: 19, line: 2, ...widened() }],
      name: "angle-bracket assertion",
    },
    {
      code: 'const x: unknown = "a";\nconst y = (x) as string;',
      errors: [widened()],
      name: "parenthesized asserted identifier",
    },
    {
      code: 'const x: unknown = "a";\nconst y = ((x)) as string;\nconst z = <number>(x);',
      errors: [widened(), widened()],
      name: "every later assertion is reported",
    },
    {
      code: 'const x: unknown = "a", y = x as string;',
      errors: [widened()],
      name: "assertion in a later declarator of the same declaration",
    },

    // Widening through the initializer assertion.
    {
      code: 'const x = "a" as unknown;\nconst y = x as string;',
      errors: [widened()],
      name: "initializer as-unknown widening",
    },
    {
      code: 'const x = ("a" as any);\nconst y = x as string;',
      errors: [widened()],
      name: "parenthesized initializer as-any widening",
    },
    {
      code: 'const x = <unknown>"a";\nconst y = x as string;',
      errors: [widened()],
      name: "initializer angle-bracket widening",
    },
    {
      code: "const x = { a: 1 } as Record<string, unknown>;\nconst y = x as { a: number };",
      errors: [widened()],
      name: "initializer record widening",
    },
    {
      code: "const x = { a: 1 } as object;\nconst y = x as { a: number };",
      errors: [widened()],
      name: "initializer object widening",
    },
    {
      code: 'const x: unknown = "a" as unknown;\nconst y = x as string;',
      errors: [widened()],
      name: "broad annotation and broad initializer assertion",
    },
    {
      code: 'const x: unknown = "a" as string;\nconst y = x as string;',
      errors: [widened()],
      name: "broad annotation over a narrow initializer assertion",
    },
    {
      code: 'const x: string = "a" as unknown;\nconst y = x as "a";',
      errors: [widened()],
      // Current behavior: a broad initializer assertion makes the binding broad
      // even when the declared annotation is narrow.
      name: "narrow annotation over broad initializer assertion",
    },

    // Evidence kinds.
    {
      code: "const x: unknown = `a`;\nconst y = x as string;",
      errors: [widened()],
      name: "template literal evidence",
    },
    {
      code: "const x: unknown = `a${b}`;\nconst y = x as string;",
      errors: [widened()],
      name: "template literal with expressions evidence",
    },
    {
      code: "const x: unknown = 1;\nconst y = x as number;",
      errors: [widened()],
      name: "number literal evidence",
    },
    {
      code: "const x: unknown = null;\nconst y = x as null;",
      errors: [widened()],
      name: "null literal evidence",
    },
    {
      code: "const x: unknown = /a/u;\nconst y = x as RegExp;",
      errors: [widened()],
      name: "regexp literal evidence",
    },
    {
      code: "const x: unknown = [1];\nconst y = x as number[];",
      errors: [widened()],
      name: "array evidence",
    },
    {
      code: "const x: unknown = {};\nconst y = x as Foo;",
      errors: [widened()],
      name: "object evidence",
    },
    {
      code: "const x: unknown = () => 1;\nconst y = x as () => number;",
      errors: [widened()],
      name: "arrow function evidence",
    },
    {
      code: "const x: unknown = function () { return 1; };\nconst y = x as () => number;",
      errors: [widened()],
      name: "function expression evidence",
    },
    {
      code: "const x: unknown = class {};\nconst y = x as Foo;",
      errors: [widened()],
      name: "class expression evidence",
    },
    {
      code: "const x: unknown = new Map();\nconst y = x as Map<string, number>;",
      errors: [widened()],
      name: "new expression evidence",
    },
    {
      code: "const x: unknown = load() as Foo;\nconst y = x as Foo;",
      errors: [widened()],
      name: "narrower assertion evidence",
    },
    {
      code: "const x: unknown = <Foo>load();\nconst y = x as Foo;",
      errors: [widened()],
      name: "narrower angle-bracket assertion evidence",
    },
    {
      code: "const x: unknown = (((load() as Foo)));\nconst y = x as Foo;",
      errors: [widened()],
      name: "parenthesized narrower assertion evidence",
    },
    {
      code: "const s: string = load();\nconst x: unknown = s;\nconst y = x as string;",
      errors: [widened()],
      name: "annotated const evidence",
    },
    {
      code: "let s: string = load();\ns = other();\nconst x: unknown = s;\nconst y = x as string;",
      errors: [widened()],
      // Current behavior: annotated evidence bindings are trusted regardless of
      // declaration kind or reassignment.
      name: "annotated reassigned let evidence",
    },
    {
      code: "function f(s: string) {\n  const x: unknown = s;\n  return x as string;\n}",
      errors: [widened()],
      name: "annotated parameter evidence in the same function",
    },
    {
      code: "const f = (s: string) => {\n  const x: unknown = s;\n  return x as string;\n};",
      errors: [widened()],
      name: "annotated arrow parameter evidence",
    },
    {
      code: 'const a = "a";\nconst b = a;\nconst c = (b);\nconst x: unknown = c;\nconst y = x as string;',
      errors: [widened()],
      name: "const chain evidence",
    },
    {
      code: "const a = load() as Foo;\nconst x: unknown = a;\nconst y = x as Foo;",
      errors: [widened()],
      name: "const chain ending in a narrow assertion",
    },
    {
      code: "const a = load() as Foo;\nconst x: object = a;\nconst y = x as Foo;",
      errors: [widened()],
      name: "object kind with identical asserted syntax",
    },
    {
      code: "const a = load() as Map<string,number>;\nconst x: object = a;\nconst y = x as Map< string ,\n  number >;",
      errors: [widened()],
      name: "identical syntax ignores whitespace",
    },
    {
      code: "const a = load() as Foo;\nconst x: Record<string, unknown> = a;\nconst y = x as Foo;",
      errors: [widened()],
      name: "record kind with identical asserted syntax",
    },
    {
      code: "const x = load() as Foo as unknown;\nconst y = x as Foo;",
      errors: [widened()],
      name: "initializer widening of a narrow assertion",
    },
    {
      code: 'const { a } = { a: "s" };\nconst x: unknown = a;\nconst y = x as string;',
      errors: [widened()],
      name: "destructured const takes evidence from its own property",
    },

    // Top kind accepts any non-broad asserted type.
    {
      code: 'const x: unknown = "a";\nconst y = x as Foo;',
      errors: [widened()],
      name: "top kind with an arbitrary type reference",
    },
    {
      code: 'const x: any = "a";\nconst y = x as string | number;',
      errors: [widened()],
      name: "top kind with a union",
    },

    // Object kind: definitely-object asserted types.
    ...[
      "number[]",
      "[number]",
      "() => void",
      "new () => Foo",
      "{ [K in keyof Foo]: 1 }",
      "{ a: number }",
      "{ a: number } & { b: string }",
      "readonly number[]",
      "(readonly [number])",
    ].map((type) => ({
      code: `const x: object = [];\nconst y = x as ${type};`,
      errors: [widened()],
      name: `object kind asserted to ${type}`,
    })),

    // Record kind: definitely narrower record types.
    ...[
      "{ a: number }",
      "{ [key: string]: unknown; a: number }",
      "{ method(): void }",
      "Record<string, number>",
      'Record<"a", string>',
      "Readonly<Record<string, string>>",
      "Readonly<{ a: number }>",
      "Readonly<Readonly<{ a: number }>>",
    ].map((type) => ({
      code: `const x: Record<string, unknown> = {};\nconst y = x as ${type};`,
      errors: [widened()],
      name: `record kind asserted to ${type}`,
    })),

    // Shadowing and scope resolution.
    {
      code: 'const x = 1;\n{\n  const x: unknown = "a";\n  const y = x as string;\n}',
      errors: [widened()],
      name: "inner broad binding shadows outer narrow binding",
    },
    {
      code: 'function f() {\n  const x: unknown = "a";\n  return x as string;\n}',
      errors: [widened()],
      name: "binding and assertion in the same function",
    },
  ],
  valid: [
    ...nonBroadAnnotations.map((type) => ({
      code: `const x: ${type} = load();\nconst y = x as { a: number };`,
      name: `non-broad annotation ${type}`,
    })),

    // Binding shape.
    {
      code: 'let x: unknown = "a";\nconst y = x as string;',
      name: "let binding",
    },
    {
      code: 'var x: unknown = "a";\nconst y = x as string;',
      name: "var binding",
    },
    {
      code: "declare const x: unknown;\nconst y = x as string;",
      name: "declared const without initializer",
    },
    {
      code: 'const [x]: unknown[] = ["a"];\nconst y = x as string;',
      name: "destructured broad binding",
    },
    {
      code: "const { a } = { a: load() };\nconst x: unknown = a;\nconst y = x as string;",
      name: "destructured call result is not evidence",
    },
    {
      code: 'const x = "a" as string;\nconst y = x as "a";',
      name: "narrow initializer assertion",
    },
    {
      code: 'const x = "a";\nconst y = x as string;',
      name: "unannotated binding",
    },
    {
      code: 'const x: unknown = "a";\nconst y = x.length as number;',
      name: "member expression assertion",
    },
    {
      code: 'const x: unknown = "a";\nconst y = x!;',
      name: "non-null assertion",
    },
    {
      code: 'const x: unknown = "a";\nconst y = x satisfies unknown;',
      name: "satisfies is not an assertion",
    },

    // Missing evidence.
    {
      code: "const x: unknown = load();\nconst y = x as string;",
      name: "call initializer",
    },
    {
      code: "const x: unknown = a.b;\nconst y = x as string;",
      name: "member initializer",
    },
    {
      code: "const x: unknown = await load();\nconst y = x as string;",
      name: "await initializer",
    },
    {
      code: "const x: unknown = cond ? 1 : 2;\nconst y = x as number;",
      name: "conditional initializer",
    },
    {
      code: "const x: unknown = load() as any;\nconst y = x as string;",
      name: "broad initializer assertion of a call",
    },
    {
      code: "const x: unknown = load() as Record<string, unknown>;\nconst y = x as string;",
      name: "evidence assertion that is itself broad",
    },
    {
      code: "const x: unknown = globalValue;\nconst y = x as string;",
      name: "unresolved identifier evidence",
    },
    {
      code: "function g() {}\nconst x: unknown = g;\nconst y = x as () => void;",
      name: "function declaration evidence",
    },
    {
      code: "class C {}\nconst x: unknown = C;\nconst y = x as typeof C;",
      name: "class declaration evidence",
    },
    {
      code: "import { v } from './v';\nconst x: unknown = v;\nconst y = x as string;",
      name: "import evidence",
    },
    {
      code: "function f(s) {\n  const x: unknown = s;\n  return x as string;\n}",
      name: "unannotated parameter evidence",
    },
    {
      code: 'let s = "a";\nconst x: unknown = s;\nconst y = x as string;',
      name: "unannotated let evidence",
    },
    {
      code: "const s: unknown = load();\nconst x: unknown = s;\nconst y = x as string;",
      name: "broadly annotated evidence",
    },
    {
      code: 'const a = "a" as unknown;\nconst x: object = a;\nconst y = x as Foo;',
      name: "const chain hitting a broad initializer assertion",
    },
    {
      code: "const a = load();\nconst b = a;\nconst x: unknown = b;\nconst y = x as string;",
      name: "const chain without evidence",
    },
    {
      code: "const a = b;\nconst b = a;\nconst x: unknown = a;\nconst y = x as string;",
      name: "cyclic const chain",
    },
    {
      code: "const x: unknown = x;\nconst y = x as string;",
      name: "self-referential binding",
    },

    // Cross-function boundaries.
    {
      code: 'const s = "a";\nfunction f() {\n  const x: unknown = s;\n  return x as string;\n}',
      name: "const evidence from an outer function scope",
    },
    {
      code: "const s: string = load();\nconst f = () => {\n  const x: unknown = s;\n  return x as string;\n};",
      name: "annotated evidence from an outer function scope",
    },
    {
      code: "function f(s: string) {\n  const g = function () {\n    const x: unknown = s;\n    return x as string;\n  };\n}",
      name: "annotated parameter from an enclosing function",
    },
    {
      code: 'const x: unknown = "a";\nfunction f() {\n  return x as string;\n}',
      name: "assertion inside a nested function",
    },
    {
      code: 'const x: unknown = "a";\nconst f = () => x as string;',
      name: "assertion inside a nested arrow",
    },
    {
      code: 'const x: unknown = "a";\nfunction f(y = x as string) {}',
      name: "assertion in parameter default belongs to the function",
    },

    // Declaration order.
    {
      code: 'const y = x as string;\nconst x: unknown = "a";',
      name: "assertion before declaration",
    },
    {
      code: "const x: unknown = (() => x as string)();",
      name: "assertion inside own initializer",
    },

    // Asserted type is broad or not narrower.
    ...[
      "unknown",
      "any",
      "object",
      "Record<string, unknown>",
      "{ [k: string]: any }",
    ].map((type) => ({
      code: `const x: unknown = "a";\nconst y = x as ${type};`,
      name: `top kind asserted to broad ${type}`,
    })),
    ...[
      "Foo",
      "{}",
      "keyof Foo",
      "Foo & { a: number }",
      "string",
      "Foo | { a: number }",
      "unique symbol",
    ].map((type) => ({
      code: `const x: object = [];\nconst y = x as ${type};`,
      name: `object kind asserted to ${type}`,
    })),
    {
      code: "const a = load() as Foo;\nconst x: object = a;\nconst y = x as Bar;",
      name: "object kind with different evidence syntax",
    },
    ...[
      "Foo",
      "{}",
      "{ [key: string]: number }",
      "Record<string>",
      'Record<"a", unknown>',
      "Readonly<Foo>",
      "Readonly",
      "Partial<{ a: number }>",
      "number[]",
      "NS.Record<string, number>",
    ].map((type) => ({
      code: `const x: Record<string, unknown> = {};\nconst y = x as ${type};`,
      name: `record kind asserted to ${type}`,
    })),

    // Shadowing and scope resolution.
    {
      code: 'const x: unknown = "a";\nfunction f(x: string) {\n  return x as "a";\n}',
      name: "parameter shadows broad binding",
    },
    {
      code: 'const x: unknown = "a";\n{\n  const x = 1;\n  const y = x as 1;\n}',
      name: "block binding shadows broad binding",
    },
    {
      code: 'function f(a = x as string) {\n  const x: unknown = "a";\n}',
      name: "parameter default does not resolve to a same-named body binding",
    },
    {
      code: 'function f(a = x as string) {\n  const x: unknown = "a";\n  return x;\n}\nconst x = 1;',
      name: "parameter default resolves to an outer non-broad binding",
    },
  ],
})
