import { noUnknownParametersRule } from "../plugins/no-unknown-parameters.js"
import { ruleTester } from "./rule-tester.js"

const unknownParameter = (parameter, location = {}) => ({
  data: { parameter },
  messageId: "unknownParameter",
  ...location,
})

ruleTester.run("no-unknown-parameters", noUnknownParametersRule, {
  invalid: [
    // Every function-like visitor.
    {
      code: "const f = (value: unknown) => 1;",
      errors: [
        unknownParameter("value", {
          column: 18,
          endColumn: 25,
          endLine: 1,
          line: 1,
        }),
      ],
      name: "arrow function",
    },
    {
      code: "function f(value: unknown) {}",
      errors: [unknownParameter("value", { column: 18 })],
      name: "function declaration",
    },
    {
      code: "const f = function (value: unknown) {};",
      errors: [unknownParameter("value")],
      name: "function expression",
    },
    {
      code: "interface Callable { (value: unknown): void }",
      errors: [unknownParameter("value")],
      name: "call signature",
    },
    {
      code: "interface Constructable { new (value: unknown): Constructable }",
      errors: [unknownParameter("value")],
      name: "construct signature",
    },
    {
      code: "type Ctor = new (value: unknown) => Ctor;",
      errors: [unknownParameter("value")],
      name: "constructor type",
    },
    {
      code: "declare function f(value: unknown): void;",
      errors: [unknownParameter("value")],
      name: "declare function",
    },
    {
      code: "function f(value: unknown): void;\nfunction f(value: string) {}",
      errors: [unknownParameter("value", { line: 1 })],
      name: "function overload signature",
    },
    {
      code: "interface Service { run(value: unknown): void }",
      errors: [unknownParameter("value")],
      name: "method signature",
    },
    {
      code: "class Service { run(value: unknown) {} }",
      errors: [unknownParameter("value")],
      name: "class method",
    },
    {
      code: "class Service { set value(next: unknown) {} }",
      errors: [unknownParameter("next")],
      name: "class setter",
    },
    {
      code: "abstract class Service { abstract run(value: unknown): void }",
      errors: [unknownParameter("value")],
      name: "abstract method",
    },
    {
      code: "const service = { run(value: unknown) {} };",
      errors: [unknownParameter("value")],
      name: "object literal method",
    },
    {
      code: "type Handler = (error: unknown) => void;",
      errors: [unknownParameter("error")],
      name: "function type",
    },
    {
      code: "function f(onError: (error: unknown) => void) {}",
      errors: [unknownParameter("error", { column: 28 })],
      name: "callback parameter type is reported, not the outer parameter",
    },

    // Parameter shapes.
    {
      code: "function f(...values: unknown) {}",
      errors: [unknownParameter("values")],
      name: "rest parameter",
    },
    {
      code: "function f(value: unknown = 1) {}",
      errors: [unknownParameter("value")],
      name: "parameter with default",
    },
    {
      code: "function f(value?: unknown) {}",
      errors: [unknownParameter("value")],
      name: "optional parameter",
    },
    {
      code: "function f({ a }: unknown) {}",
      errors: [unknownParameter("{ a }")],
      name: "destructured parameter",
    },
    {
      code: "class Service { constructor(private readonly value: unknown) {} }",
      errors: [unknownParameter("value")],
      name: "TS parameter property",
    },
    {
      code: "function f(this: unknown) {}",
      errors: [unknownParameter("this")],
      name: "this parameter",
    },
    {
      code: "function f(a: unknown, b: string, c: unknown) {}",
      errors: [
        unknownParameter("a", { column: 14 }),
        unknownParameter("c", { column: 37 }),
      ],
      name: "each unknown parameter is reported",
    },

    // Unions, parentheses and aliases.
    {
      code: "function f(value: string | unknown) {}",
      errors: [unknownParameter("value", { column: 18, endColumn: 34 })],
      name: "union containing unknown reports the whole union",
    },
    {
      code: "function f(value: string | (number | (unknown))) {}",
      errors: [unknownParameter("value")],
      name: "nested parenthesized union",
    },
    {
      code: "type Input = unknown;\nfunction f(value: Input) {}",
      errors: [unknownParameter("value", { line: 2 })],
      name: "local alias",
    },
    {
      code: "function f(value: Input) {}\ntype Input = unknown;",
      errors: [unknownParameter("value", { line: 1 })],
      name: "forward-declared alias",
    },
    {
      code: "type Box<T = unknown> = T;\nfunction f(value: Box) {}",
      errors: [unknownParameter("value")],
      name: "generic alias default",
    },
    {
      code: "type Box<T> = T;\nfunction f(value: Box<unknown>) {}",
      errors: [unknownParameter("value")],
      name: "generic alias with explicit unknown argument",
    },

    // Type guards only exempt the parameter they narrow.
    {
      code: "function isUser(value: unknown, context: unknown): value is User { return true; }",
      errors: [unknownParameter("context", { column: 41 })],
      name: "type guard does not exempt other parameters",
    },
    {
      code: "function check(value: unknown): boolean { return true; }",
      errors: [unknownParameter("value")],
      name: "boolean return is not a type guard",
    },
    {
      code: "function parse(input: unknown): User { return input as User; }",
      errors: [unknownParameter("input")],
      name: "plain parser",
    },
  ],
  valid: [
    "function f(value: string) {}",
    "function f(value) {}",
    "function f(value: any) {}",
    "function f(value: unknown[]) {}",
    "function f(...values: unknown[]) {}",
    "function f(value: Array<unknown>) {}",
    "function f(value: Record<string, unknown>) {}",
    "function f(value: unknown & string) {}",
    "function f(value: () => unknown) {}",
    "function f(): unknown { return 1; }",
    "const value: unknown = 1;",
    "try {} catch (error: unknown) {}",
    "interface Shape { value: unknown }",
    "type Input = unknown;",
    "function f<T extends unknown>(value: T) {}",
    {
      code: "function isUser(value: unknown): value is User { return true; }",
      name: "type guard parameter",
    },
    {
      code: "const isUser = (value: unknown): value is User => true;",
      name: "arrow type guard",
    },
    {
      code: "function assertUser(value: unknown): asserts value is User {}",
      name: "assertion function",
    },
    {
      code: "function assertDefined(value: unknown): asserts value {}",
      name: "assertion without a narrowed type",
    },
    {
      code: "interface Guards { isUser(value: unknown): value is User }",
      name: "type guard signature",
    },
    {
      code: "type Guard = (value: unknown) => value is User;",
      name: "type guard function type",
    },
    {
      code: "type Input = string;\nfunction f(value: Input) {}",
      name: "non-unknown alias",
    },
    {
      code: "function f(value: Input) {}",
      name: "unresolved reference",
    },
    {
      code: 'import type { Input } from "./input";\nfunction f(value: Input) {}',
      name: "imported type",
    },
    {
      code: "type T = unknown;\nfunction f<T>(value: T) {}",
      name: "function type parameter shadows alias",
    },
    {
      code: "type Box<T = unknown> = T;\nfunction f(value: Box<string>) {}",
      name: "explicit argument overrides unknown default",
    },
  ],
})
