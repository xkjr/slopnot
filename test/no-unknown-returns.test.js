import { noUnknownReturnsRule } from "../plugins/no-unknown-returns.js"
import { ruleTester } from "./rule-tester.js"

const unknownReturn = (location = {}) => ({
  messageId: "unknownReturn",
  ...location,
})

ruleTester.run("no-unknown-returns", noUnknownReturnsRule, {
  invalid: [
    // Every function-like visitor.
    {
      code: "const f = (): unknown => 1;",
      errors: [
        unknownReturn({ column: 14, endColumn: 21, endLine: 1, line: 1 }),
      ],
      name: "arrow function",
    },
    {
      code: "function f(): unknown { return 1; }",
      errors: [unknownReturn({ column: 14, endColumn: 21, line: 1 })],
      name: "function declaration",
    },
    {
      code: "const f = function (): unknown { return 1; };",
      errors: [unknownReturn()],
      name: "function expression",
    },
    {
      code: "interface Callable { (): unknown }",
      errors: [unknownReturn({ column: 25, line: 1 })],
      name: "call signature",
    },
    {
      code: "interface Constructable { new (): unknown }",
      errors: [unknownReturn()],
      name: "construct signature",
    },
    {
      code: "type Ctor = new () => unknown;",
      errors: [unknownReturn({ column: 22 })],
      name: "constructor type",
    },
    {
      code: "type Ctor = abstract new () => unknown;",
      errors: [unknownReturn()],
      name: "abstract constructor type",
    },
    {
      code: "declare function f(): unknown;",
      errors: [unknownReturn()],
      name: "declare function",
    },
    {
      code: "function f(value: string): unknown;\nfunction f(value: unknown): string { return ''; }",
      errors: [unknownReturn({ line: 1 })],
      name: "function overload signature",
    },
    {
      code: "interface Service { run(): unknown }",
      errors: [unknownReturn()],
      name: "method signature",
    },
    {
      code: "interface Service { get value(): unknown }",
      errors: [unknownReturn()],
      name: "getter signature",
    },
    {
      code: "class Service { run(): unknown { return 1; } }",
      errors: [unknownReturn()],
      name: "class method",
    },
    {
      code: "class Service { get value(): unknown { return 1; } }",
      errors: [unknownReturn()],
      name: "class getter",
    },
    {
      code: "const service = { run(): unknown { return 1; } };",
      errors: [unknownReturn()],
      name: "object literal method",
    },
    {
      code: "abstract class Service { abstract run(): unknown }",
      errors: [unknownReturn()],
      name: "abstract class method without body",
    },
    {
      code: "class Service {\n  run(value: string): unknown;\n  run(value: unknown) { return value; }\n}",
      errors: [unknownReturn({ column: 22, line: 2 })],
      name: "class method overload without body",
    },
    {
      code: "declare class Service { run(): unknown }",
      errors: [unknownReturn()],
      name: "ambient class method",
    },
    {
      code: "type Handler = () => unknown;",
      errors: [unknownReturn({ column: 21 })],
      name: "function type",
    },
    {
      code: "function f(callback: () => unknown): void {}",
      errors: [unknownReturn()],
      name: "function type in a parameter",
    },
    {
      code: "function f(): () => unknown { return () => 1; }",
      errors: [unknownReturn({ column: 20 })],
      name: "returned function type, not the outer function, is reported",
    },
    {
      code: "const f = async (): Promise<unknown> => 1;",
      errors: [unknownReturn({ column: 20, endColumn: 36 })],
      name: "async arrow returning Promise<unknown>",
    },

    // Unions, parentheses and promises.
    {
      code: "function f(): string | unknown { return ''; }",
      errors: [unknownReturn({ column: 14, endColumn: 30 })],
      name: "union containing unknown reports the whole union",
    },
    {
      code: "function f(): (unknown) { return 1; }",
      errors: [unknownReturn()],
      name: "parenthesized unknown",
    },
    {
      code: "function f(): string | (number | (unknown)) { return 1; }",
      errors: [unknownReturn()],
      name: "nested parenthesized union",
    },
    {
      code: "async function f(): Promise<unknown> { return 1; }",
      errors: [unknownReturn()],
      name: "Promise<unknown>",
    },
    {
      code: "function f(): PromiseLike<unknown> { return Promise.resolve(1); }",
      errors: [unknownReturn()],
      name: "PromiseLike<unknown>",
    },
    {
      code: "async function f(): Promise<string | unknown> { return 1; }",
      errors: [unknownReturn()],
      name: "Promise of union containing unknown",
    },
    {
      code: "async function f(): Promise<(unknown)> { return 1; }",
      errors: [unknownReturn()],
      name: "Promise of parenthesized unknown",
    },
    {
      code: "function f(): Promise<Promise<unknown>> { return Promise.resolve(Promise.resolve(1)); }",
      errors: [unknownReturn()],
      name: "nested Promise",
    },
    {
      code: "function f(): Promise<PromiseLike<unknown>> { return Promise.resolve(Promise.resolve(1)); }",
      errors: [unknownReturn()],
      name: "Promise of PromiseLike",
    },
    {
      code: "function f(): string | Promise<unknown> { return ''; }",
      errors: [unknownReturn()],
      name: "union containing Promise<unknown>",
    },
    {
      code: "function f(): (Promise<unknown>) { return Promise.resolve(1); }",
      errors: [unknownReturn()],
      name: "parenthesized Promise<unknown>",
    },
    {
      code: "function f(): Promise<unknown, string> { return Promise.resolve(1); }",
      errors: [unknownReturn()],
      name: "only the first Promise argument is inspected",
    },

    // Aliases.
    {
      code: "type Output = unknown;\nfunction f(): Output { return 1; }",
      errors: [unknownReturn({ column: 14, line: 2 })],
      name: "local alias",
    },
    {
      code: "function f(): Output { return 1; }\ntype Output = unknown;",
      errors: [unknownReturn({ line: 1 })],
      name: "forward-declared alias",
    },
    {
      code: "type A = B;\ntype B = C | string;\ntype C = unknown;\nfunction f(): A { return 1; }",
      errors: [unknownReturn({ line: 4 })],
      name: "chained aliases",
    },
    {
      code: "type Output = unknown;\nasync function f(): Promise<Output> { return 1; }",
      errors: [unknownReturn()],
      name: "Promise of alias to unknown",
    },
    {
      code: "type Output = Promise<unknown>;\nfunction f(): Output { return Promise.resolve(1); }",
      errors: [unknownReturn()],
      name: "alias to Promise<unknown>",
    },
    {
      code: "type Output = PromiseLike<unknown>;\nfunction f(): Output { return Promise.resolve(1); }",
      errors: [unknownReturn()],
      name: "alias to PromiseLike<unknown>",
    },
    {
      code: "type Async<T> = Promise<T>;\nfunction f(): Async<unknown> { return Promise.resolve(1); }",
      errors: [unknownReturn()],
      name: "generic alias to Promise with unknown argument",
    },
    {
      code: "type Box<T> = T;\nfunction f(): Box<unknown> { return 1; }",
      errors: [unknownReturn()],
      name: "generic alias with explicit unknown argument",
    },
    {
      code: "type Box<T = unknown> = T;\nfunction f(): Box { return 1; }",
      errors: [unknownReturn()],
      name: "generic alias default",
    },
    {
      code: "type Pair<A, B = A> = B;\nfunction f(): Pair<unknown> { return 1; }",
      errors: [unknownReturn()],
      name: "default referencing an earlier explicit parameter",
    },
    {
      code: "type Pair<A = unknown, B = Promise<A>> = B;\nfunction f(): Pair { return Promise.resolve(1); }",
      errors: [unknownReturn()],
      name: "default referencing an earlier default inside Promise",
    },
    {
      code: "type T = unknown;\ntype Box<U> = U;\nfunction f(): Box<T> { return 1; }",
      errors: [unknownReturn()],
      name: "explicit argument resolved in the caller scope",
    },
    {
      code: "type Promise<T> = T;\nfunction f(): Promise<unknown> { return 1; }",
      errors: [unknownReturn()],
      name: "local Promise alias is resolved before the Promise check",
    },
    {
      code: "type Loop = Loop | unknown;\nfunction f(): Loop { return 1; }",
      errors: [unknownReturn()],
      name: "recursive alias still matches its unknown branch",
    },

    // Scopes.
    {
      code: "{\n  type Output = unknown;\n  function f(): Output { return 1; }\n}",
      errors: [unknownReturn({ line: 3 })],
      name: "block-scoped alias used in its block",
    },
    {
      code: "namespace Space {\n  type Output = unknown;\n  export function f(): Output { return 1; }\n}",
      errors: [unknownReturn({ line: 3 })],
      name: "namespace-scoped alias used in its namespace",
    },
    {
      code: "type Output = string;\n{\n  type Output = unknown;\n  function f(): Output { return 1; }\n}\nfunction g(): Output { return ''; }",
      errors: [unknownReturn({ line: 4 })],
      name: "inner alias shadows outer alias only inside the block",
    },
    {
      code: "type U = unknown;\ntype C<T> = T extends Array<infer U> ? string : () => U;",
      errors: [unknownReturn()],
      name: "infer does not shadow the alias in the false branch",
    },
    {
      code: "type T = unknown;\nfunction f<U>(): T { return 1; }",
      errors: [unknownReturn()],
      name: "unrelated type parameter does not shadow alias",
    },
  ],
  valid: [
    "function f() { return 1; }",
    "const f = () => 1;",
    "function f(): string { return ''; }",
    "function f(value: unknown): string { return ''; }",
    "function f(): unknown[] { return []; }",
    "function f(): Array<unknown> { return []; }",
    "function f(): Record<string, unknown> { return {}; }",
    "function f(): unknown & string { return ''; }",
    "function f(): any { return 1; }",
    "function f(): never { throw new Error(); }",
    "function f(value: unknown): value is string { return true; }",
    "function f(value: unknown): asserts value is string {}",
    "const value: unknown = 1;",
    "interface Shape { value: unknown }",
    "type Output = unknown;",
    {
      code: "function f(): Promise { return Promise.resolve(1); }",
      name: "Promise without type arguments",
    },
    {
      code: "async function f(): Promise<string> { return ''; }",
      name: "Promise of a concrete type",
    },
    {
      code: "function f(): Promise<unknown[]> { return Promise.resolve([]); }",
      name: "Promise of unknown array",
    },
    {
      code: "function f(): Set<unknown> { return new Set(); }",
      name: "other generic containers of unknown",
    },
    {
      code: "function f(): globalThis.Promise<unknown> { return Promise.resolve(1); }",
      name: "qualified Promise is not inspected",
    },
    {
      code: "type Promise<T> = string;\nfunction f(): Promise<unknown> { return ''; }",
      name: "local Promise alias to a concrete type",
    },
    {
      code: "type Output = string;\nfunction f(): Output { return ''; }",
      name: "non-unknown alias",
    },
    {
      code: "function f(): Output { return 1; }",
      name: "unresolved reference",
    },
    {
      code: "interface Output {}\nfunction f(): Output { return {}; }",
      name: "interface is not an alias",
    },
    {
      code: 'import type { Output } from "./output";\nfunction f(): Output { return 1; }',
      name: "imported type",
    },
    {
      code: 'import type { Output } from "./output";\ntype Output = unknown;\nfunction f(): Output { return 1; }',
      name: "import and alias with the same name are ambiguous",
    },
    {
      code: "namespace Space { export type Output = unknown; }\nfunction f(): Space.Output { return 1; }",
      name: "qualified names are not resolved",
    },
    {
      code: "{\n  type Output = unknown;\n}\nfunction f(): Output { return 1; }",
      name: "block-scoped alias is not visible outside its block",
    },
    {
      code: "type T = unknown;\nfunction f<T>(): T { return 1 as T; }",
      name: "function type parameter shadows alias",
    },
    {
      code: "type T = unknown;\ntype Factory<T> = () => T;",
      name: "alias type parameter shadows alias",
    },
    {
      code: "type T = unknown;\ninterface Service { run<T>(): T }",
      name: "method signature type parameter shadows alias",
    },
    {
      code: "type K = unknown;\ntype M = { [K in string]: () => K };",
      name: "mapped key shadows alias in the value type",
    },
    {
      code: "type U = unknown;\ntype C<T> = T extends Array<infer U> ? () => U : string;",
      name: "infer shadows alias in the true branch",
    },
    {
      code: "type Box<T> = T;\nfunction f(): Box { return 1; }",
      name: "generic alias missing a required argument is unresolved",
    },
    {
      code: "type Box<T = unknown> = T;\nfunction f(): Box<string> { return ''; }",
      name: "explicit argument overrides unknown default",
    },
    {
      code: "type Async<T> = Promise<T>;\nfunction f(): Async { return Promise.resolve(1); }",
      name: "Promise alias missing its argument is unresolved",
    },
    {
      code: "type A = B;\ntype B = A;\nfunction f(): A { return 1; }",
      name: "mutually recursive aliases terminate",
    },
    {
      code: "type Output = unknown;\nconst f = (): Output[] => [];",
      name: "array of unknown alias",
    },
  ],
})
