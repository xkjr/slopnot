import { noObjectParamsRule } from "../plugins/no-object-params.js"
import { ruleTester } from "./rule-tester.js"

const objectParameter = (parameter, location = {}) => ({
  data: { parameter },
  messageId: "objectParameter",
  ...location,
})

ruleTester.run("no-object-params", noObjectParamsRule, {
  invalid: [
    // Every function-like visitor.
    {
      code: "const f = (value: object) => value;",
      errors: [
        objectParameter("value", {
          column: 18,
          endColumn: 24,
          endLine: 1,
          line: 1,
        }),
      ],
      name: "arrow function",
    },
    {
      code: "function f(value: object) {}",
      errors: [objectParameter("value", { column: 18, line: 1 })],
      name: "function declaration",
    },
    {
      code: "const f = function (value: object) {};",
      errors: [objectParameter("value")],
      name: "function expression",
    },
    {
      code: "interface Callable { (value: object): void }",
      errors: [objectParameter("value", { column: 29, line: 1 })],
      name: "call signature",
    },
    {
      code: "interface Constructable { new (value: object): Constructable }",
      errors: [objectParameter("value")],
      name: "construct signature",
    },
    {
      code: "type Ctor = new (value: object) => unknown;",
      errors: [objectParameter("value")],
      name: "constructor type",
    },
    {
      code: "type Ctor = abstract new (value: object) => unknown;",
      errors: [objectParameter("value")],
      name: "abstract constructor type",
    },
    {
      code: "declare function f(value: object): void;",
      errors: [objectParameter("value")],
      name: "declare function",
    },
    {
      code: "function f(value: object): void;\nfunction f(value: unknown) {}",
      errors: [objectParameter("value", { column: 18, line: 1 })],
      name: "function overload signature",
    },
    {
      code: "interface Service { run(value: object): void }",
      errors: [objectParameter("value")],
      name: "method signature",
    },
    {
      code: "type Service = { run?(value: object): void };",
      errors: [objectParameter("value")],
      name: "optional method signature in type literal",
    },
    {
      code: "class Service { run(value: object) {} }",
      errors: [objectParameter("value")],
      name: "class method",
    },
    {
      code: "class Service { set value(next: object) {} }",
      errors: [objectParameter("next")],
      name: "class setter",
    },
    {
      code: "const service = { run(value: object) {} };",
      errors: [objectParameter("value")],
      name: "object literal method",
    },
    {
      code: "abstract class Service { abstract run(value: object): void }",
      errors: [objectParameter("value")],
      name: "abstract class method without body",
    },
    {
      code: "class Service {\n  run(value: object): void;\n  run(value: unknown) {}\n}",
      errors: [objectParameter("value", { column: 13, line: 2 })],
      name: "class method overload without body",
    },
    {
      code: "declare class Service { run(value: object): void }",
      errors: [objectParameter("value")],
      name: "ambient class method",
    },
    {
      code: "type Handler = (value: object) => void;",
      errors: [objectParameter("value")],
      name: "function type",
    },
    {
      code: "let handler: (value: object) => void;",
      errors: [objectParameter("value")],
      name: "function type annotation on variable",
    },

    // Parameter shapes.
    {
      code: "function f(...values: object) {}",
      errors: [objectParameter("values")],
      name: "rest parameter",
    },
    {
      code: "function f(value: object = {}) {}",
      errors: [objectParameter("value")],
      name: "parameter with default",
    },
    {
      code: "function f({ a, b }: object) {}",
      errors: [objectParameter("{ a, b }", { column: 21, line: 1 })],
      name: "object destructuring uses binding text without annotation",
    },
    {
      code: "function f([first, second]: object) {}",
      errors: [objectParameter("[first, second]")],
      name: "array destructuring",
    },
    {
      code: "function f({ a }: object = {}) {}",
      errors: [objectParameter("{ a }")],
      name: "destructured parameter with default",
    },
    {
      code: "function f({\n  a,\n  b,\n}: object) {}",
      errors: [objectParameter("{\n  a,\n  b,\n}", { line: 4 })],
      name: "multiline destructuring keeps the binding text",
    },
    {
      code: "class Service { constructor(private readonly value: object) {} }",
      errors: [objectParameter("value")],
      name: "TS parameter property",
    },
    {
      code: "class Service { constructor(public value: object = {}) {} }",
      errors: [objectParameter("value")],
      name: "TS parameter property with default",
    },
    {
      code: "function f(this: object) {}",
      errors: [objectParameter("this")],
      name: "this parameter",
    },
    {
      code: "function f(a: object, b: string, c: object) {}",
      errors: [
        objectParameter("a", { column: 14 }),
        objectParameter("c", { column: 36 }),
      ],
      name: "each object parameter is reported",
    },
    {
      code: "function f(value?: object) {}",
      errors: [objectParameter("value")],
      name: "optional parameter",
    },

    // Unions and parentheses.
    {
      code: "function f(value: string | object) {}",
      errors: [objectParameter("value", { column: 18, endColumn: 33 })],
      name: "union containing object reports the whole union",
    },
    {
      code: "function f(value: (object)) {}",
      errors: [objectParameter("value")],
      name: "parenthesized object",
    },
    {
      code: "function f(value: string | (number | (object))) {}",
      errors: [objectParameter("value")],
      name: "nested parenthesized union",
    },

    // Aliases.
    {
      code: "type Input = object;\nfunction f(value: Input) {}",
      errors: [objectParameter("value", { column: 18, line: 2 })],
      name: "local alias",
    },
    {
      code: "function f(value: Input) {}\ntype Input = object;",
      errors: [objectParameter("value", { line: 1 })],
      name: "forward-declared alias",
    },
    {
      code: "type A = B;\ntype B = C | string;\ntype C = object;\nfunction f(value: A) {}",
      errors: [objectParameter("value", { line: 4 })],
      name: "chained aliases",
    },
    {
      code: "type Input = (string | object);\nfunction f(value: Input) {}",
      errors: [objectParameter("value")],
      name: "alias to parenthesized union",
    },
    {
      code: "type Input = string;\nfunction f(value: Input | object) {}",
      errors: [objectParameter("value")],
      name: "union of non-object alias and object",
    },
    {
      code: "export type Input = object;\nexport function f(value: Input) {}",
      errors: [objectParameter("value")],
      name: "exported alias",
    },
    {
      code: "type Box<T> = T;\nfunction f(value: Box<object>) {}",
      errors: [objectParameter("value")],
      name: "generic alias with explicit object argument",
    },
    {
      code: "type Box<T = object> = T;\nfunction f(value: Box) {}",
      errors: [objectParameter("value")],
      name: "generic alias default",
    },
    {
      code: "type Pair<A, B = A> = B;\nfunction f(value: Pair<object>) {}",
      errors: [objectParameter("value")],
      name: "default referencing an earlier explicit parameter",
    },
    {
      code: "type Pair<A = object, B = A> = B;\nfunction f(value: Pair) {}",
      errors: [objectParameter("value")],
      name: "default referencing an earlier default",
    },
    {
      code: "type Inner<T> = T | string;\ntype Outer<U> = Inner<U>;\nfunction f(value: Outer<object>) {}",
      errors: [objectParameter("value")],
      name: "argument forwarded through nested generic aliases",
    },
    {
      code: "type T = object;\ntype Box<U> = U;\nfunction f(value: Box<T>) {}",
      errors: [objectParameter("value")],
      name: "explicit argument resolved in the caller scope",
    },
    {
      code: "type Input = object;\ntype Box<T> = T;\ntype Wrap<Input> = Box<Input>;\nfunction f(value: Wrap<string>) {}\nfunction g(value: Wrap<Input>) {}",
      errors: [objectParameter("value", { line: 5 })],
      name: "alias parameter shadowing an outer alias is substituted",
    },
    {
      code: "type Loop = Loop | object;\nfunction f(value: Loop) {}",
      errors: [objectParameter("value")],
      name: "recursive alias still matches its object branch",
    },

    // Scopes.
    {
      code: "{\n  type Input = object;\n  function f(value: Input) {}\n}",
      errors: [objectParameter("value", { line: 3 })],
      name: "block-scoped alias used in its block",
    },
    {
      code: "namespace Space {\n  type Input = object;\n  export function f(value: Input) {}\n}",
      errors: [objectParameter("value", { line: 3 })],
      name: "namespace-scoped alias used in its namespace",
    },
    {
      code: "type Input = string;\n{\n  type Input = object;\n  function f(value: Input) {}\n}\nfunction g(value: Input) {}",
      errors: [objectParameter("value", { line: 4 })],
      name: "inner alias shadows outer alias only inside the block",
    },
    {
      code: "type Input = object;\nfunction outer() {\n  function f(value: Input) {}\n}",
      errors: [objectParameter("value", { line: 3 })],
      name: "outer alias is visible in nested scopes",
    },
    {
      code: "class Service { static { type Input = object; function f(value: Input) {} } }",
      errors: [objectParameter("value")],
      name: "static block alias",
    },
    {
      code: "switch (1) {\n  case 1:\n    type Input = object;\n    function f(value: Input) {}\n}",
      errors: [objectParameter("value", { line: 4 })],
      name: "switch-scoped alias",
    },
    {
      code: "type U = object;\ntype C<T> = T extends Array<infer U> ? string : (value: U) => void;",
      errors: [objectParameter("value")],
      name: "infer does not shadow the alias in the false branch",
    },
    {
      code: "type K = object;\ntype M = { [K in string]: string } & ((value: K) => void);",
      errors: [objectParameter("value")],
      name: "mapped key does not shadow outside the mapped type",
    },
    {
      code: "type K = object;\ntype M = { [P in keyof ((value: K) => void)]: P };",
      errors: [objectParameter("value")],
      name: "mapped key only shadows its name and value types",
    },
    {
      code: "type Input = object;\nconst C = class Other { run(value: Input) {} };",
      errors: [objectParameter("value")],
      name: "class expression with a different name does not shadow",
    },
    {
      code: "type T = object;\nfunction f<U>(value: T) {}",
      errors: [objectParameter("value")],
      name: "unrelated type parameter does not shadow alias",
    },
  ],
  valid: [
    "function f(value: Record<string, string>) {}",
    "function f(value: Object) {}",
    "function f(value: {}) {}",
    "function f(value: object[]) {}",
    "function f(value: Array<object>) {}",
    "function f(value: string & object) {}",
    "function f(value) {}",
    "function f({ a }) {}",
    "function f(...values) {}",
    "function f(value = {}) {}",
    "function f(): object { return {}; }",
    "const value: object = {};",
    "interface Shape { value: object }",
    "type Input = object;",
    {
      code: "function f(...values: object[]) {}",
      name: "rest of object array",
    },
    {
      code: "function f(value: () => object) {}",
      name: "object returned from parameter callback",
    },
    {
      code: "type Input = string;\nfunction f(value: Input) {}",
      name: "non-object alias",
    },
    {
      code: "function f(value: Input) {}",
      name: "unresolved reference",
    },
    {
      code: "interface Input {}\nfunction f(value: Input) {}",
      name: "interface is not an alias",
    },
    {
      code: "class Input {}\nfunction f(value: Input) {}",
      name: "class is not an alias",
    },
    {
      code: "enum Input { A }\nfunction f(value: Input) {}",
      name: "enum is not an alias",
    },
    {
      code: 'import type { Input } from "./input";\nfunction f(value: Input) {}',
      name: "imported type",
    },
    {
      code: 'import type { Input } from "./input";\ntype Input = object;\nfunction f(value: Input) {}',
      name: "import and alias with the same name are ambiguous",
    },
    // Same-scope alias/alias, alias/interface, alias/class and alias/enum
    // duplicates fail to parse, so ambiguity is exercised through imports.
    {
      code: 'import Input from "./input";\ntype Input = object;\nfunction f(value: Input) {}',
      name: "default import and alias with the same name are ambiguous",
    },
    {
      code: 'import * as Input from "./input";\ntype Input = object;\nfunction f(value: Input) {}',
      name: "namespace import and alias with the same name are ambiguous",
    },
    {
      code: 'function f(value: Input) {}\ntype Input = object;\nimport { Input } from "./input";',
      name: "ambiguity applies regardless of declaration order",
    },
    {
      code: "type Input = object;\nconst C = class Input { run(value: Input) {} };",
      name: "named class expression shadows alias inside itself",
    },
    {
      code: "namespace Space { export type Input = object; }\nfunction f(value: Space.Input) {}",
      name: "qualified names are not resolved",
    },
    {
      code: "{\n  type Input = object;\n}\nfunction f(value: Input) {}",
      name: "block-scoped alias is not visible outside its block",
    },
    {
      code: "namespace Space {\n  type Input = object;\n}\nfunction f(value: Input) {}",
      name: "namespace-scoped alias is not visible outside",
    },
    {
      code: "{\n  function f(value: Input) {}\n}\n{\n  type Input = object;\n}",
      name: "sibling block alias is not visible",
    },
    {
      code: "type T = object;\nfunction f<T>(value: T) {}",
      name: "function type parameter shadows alias",
    },
    {
      code: "type T = object;\nconst f = <T,>(value: T) => value;",
      name: "arrow type parameter shadows alias",
    },
    {
      code: "type T = object;\nclass Box<T> { run(value: T) {} }",
      name: "class type parameter shadows alias",
    },
    {
      code: "type T = object;\ninterface Box<T> { run(value: T): void }",
      name: "interface type parameter shadows alias",
    },
    {
      code: "type T = object;\ntype Handler<T> = (value: T) => void;",
      name: "alias type parameter shadows alias",
    },
    {
      code: "type T = object;\ntype Handler = <T>(value: T) => void;",
      name: "function type parameter shadows alias",
    },
    {
      code: "type T = object;\ninterface Service { run<T>(value: T): void }",
      name: "method signature type parameter shadows alias",
    },
    {
      code: "type K = object;\ntype M = { [K in string]: (value: K) => void };",
      name: "mapped key shadows alias in the value type",
    },
    {
      code: "type K = object;\ntype M = { [K in string as ((value: K) => void) extends never ? never : string]: K };",
      name: "mapped key shadows alias in the name type",
    },
    {
      code: "type U = object;\ntype C<T> = T extends Array<infer U> ? (value: U) => void : string;",
      name: "infer shadows alias in the true branch",
    },
    {
      code: "type U = object;\ntype C<T> = T extends { a: [infer U] } ? (value: U) => void : string;",
      name: "nested infer shadows alias in the true branch",
    },
    {
      code: "type Box<T> = T;\nfunction f(value: Box) {}",
      name: "generic alias missing a required argument is unresolved",
    },
    {
      code: "type Box<T> = T;\nfunction f(value: Box<string>) {}",
      name: "generic alias with non-object argument",
    },
    {
      code: "type Pair<A, B = A> = B;\nfunction f(value: Pair<object, string>) {}",
      name: "explicit argument overrides default",
    },
    {
      code: "type Box<T = object> = T;\nfunction f(value: Box<string>) {}",
      name: "explicit argument overrides object default",
    },
    {
      code: "type Apply<T> = T<string>;\nfunction f(value: Apply<object>) {}",
      name: "type parameter with its own arguments is not substituted",
    },
    {
      code: "type A = B;\ntype B = A;\nfunction f(value: A) {}",
      name: "mutually recursive aliases terminate",
    },
    {
      code: "type Loop = Loop;\nfunction f(value: Loop) {}",
      name: "self-recursive alias terminates",
    },
  ],
})
