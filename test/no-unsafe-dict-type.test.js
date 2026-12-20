import { noUnsafeDictionaryTypeRule } from "../plugins/no-unsafe-dict-type.js"
import { ruleTester } from "./rule-tester.js"

/** Expected report; lines are 1-based and columns 0-based, as Oxlint's RuleTester compares them. */
function unsafe(value, line, column, endLine, endColumn) {
  return {
    column,
    data: { value },
    endColumn,
    endLine,
    line,
    messageId: "unsafeDictionary",
  }
}

ruleTester.run(
  "no-unsafe-dict-type: Record value types",
  noUnsafeDictionaryTypeRule,
  {
    invalid: [
      {
        code: "type A = Record<string, unknown>;",
        errors: [unsafe("unknown", 1, 9, 1, 32)],
        name: "unknown value",
      },
      {
        code: "type A = Record<string, any>;",
        errors: [unsafe("any", 1, 9, 1, 28)],
        name: "any value",
      },
      {
        code: "type A = Record<string, object>;",
        errors: [unsafe("object", 1, 9, 1, 31)],
        name: "object value",
      },
      {
        code: "type A = Record<string, {}>;",
        errors: [unsafe("empty-object", 1, 9, 1, 27)],
        name: "empty object literal value",
      },
      {
        code: "type A = Record<string, { a?: never }>;",
        errors: [unsafe("empty-object", 1, 9, 1, 38)],
        name: "optional never-only member literal counts as empty",
      },
      {
        code: "type A = Record<string, { a?: never; b?: (never) }>;",
        errors: [unsafe("empty-object", 1, 9, 1, 51)],
        name: "parenthesized optional never members count as empty",
      },
      {
        code: "type A = Record<string, (unknown)>;",
        errors: [unsafe("unknown", 1, 9, 1, 34)],
        name: "parenthesized unknown value",
      },
      {
        code: "type A = Record<PropertyKey, unknown>;",
        errors: [unsafe("unknown", 1, 9, 1, 37)],
        name: "PropertyKey key",
      },
      {
        code: 'type A = Record<"a" | "b", unknown>;',
        errors: [unsafe("unknown", 1, 9, 1, 35)],
        name: "finite literal keys are not inspected",
      },
      {
        code: "function f(x: Record<string, unknown>) {}",
        errors: [unsafe("unknown", 1, 14, 1, 37)],
        name: "parameter annotation",
      },
      {
        code: "let f = (x: Record<string, unknown>): Record<string, any> => x;",
        errors: [unsafe("unknown", 1, 12, 1, 35), unsafe("any", 1, 38, 1, 57)],
        name: "every annotation reports separately",
      },
      {
        code: "let x = {} as Record<string, unknown>;",
        errors: [unsafe("unknown", 1, 14, 1, 37)],
        name: "as expression target",
      },
      {
        code: "let x = y satisfies Record<string, object>;",
        errors: [unsafe("object", 1, 20, 1, 42)],
        name: "satisfies target",
      },
      {
        code: "type A = Record<string, unknown>[];",
        errors: [unsafe("unknown", 1, 9, 1, 32)],
        name: "array element",
      },
      {
        code: "let x: Array<Record<string, unknown>>;",
        errors: [unsafe("unknown", 1, 13, 1, 36)],
        name: "generic argument",
      },
      {
        code: "type A = Record<string, unknown> & { a: string };",
        errors: [unsafe("unknown", 1, 9, 1, 32)],
        name: "intersection member",
      },
      {
        code: "type A = { a: Record<string, any> };",
        errors: [unsafe("any", 1, 14, 1, 33)],
        name: "property type",
      },
    ],
    valid: [
      {
        code: "type A = Record<string, { a: never }>;",
        name: "required never member is not empty",
      },
      {
        code: "type A = Record<string, { a?: string }>;",
        name: "optional non-never member",
      },
      {
        code: "type A = Record<string, { a?: never; b?: string }>;",
        name: "mixed never and concrete members",
      },
      {
        code: "type A = Record<string, { a?(): never }>;",
        name: "optional method returning never is not empty",
      },
      { code: "type A = Record<string, string>;", name: "concrete value" },
      { code: "type A = Record<string, unknown[]>;", name: "array of unknown" },
      {
        code: "type A = Record<string, readonly unknown[]>;",
        name: "readonly array of unknown",
      },
      { code: "type A = Record<string>;", name: "missing value argument" },
      { code: "type A = Record;", name: "missing type arguments" },
      {
        code: "type A = Foo.Record<string, unknown>;",
        name: "qualified Record name",
      },
      {
        code: "type A = Record<string, Foo.Bar>;",
        name: "qualified value name",
      },
    ],
  }
)

ruleTester.run(
  "no-unsafe-dict-type: index signature type literals",
  noUnsafeDictionaryTypeRule,
  {
    invalid: [
      {
        code: "let x: { [k: string]: any };",
        errors: [unsafe("any", 1, 7, 1, 27)],
        name: "any index signature",
      },
      {
        code: "let x: { [k: string]: unknown; [k: number]: string };",
        errors: [unsafe("unknown", 1, 7, 1, 52)],
        name: "first unsafe signature wins",
      },
      {
        code: "let x: { [k: number]: string; [k: string]: object };",
        errors: [unsafe("object", 1, 7, 1, 51)],
        name: "later unsafe signature",
      },
      {
        code: "let x: { readonly [k: string]: {} };",
        errors: [unsafe("empty-object", 1, 7, 1, 35)],
        name: "readonly index signature",
      },
      {
        code: 'type T1 = { [k: string]: unknown }["x"];',
        errors: [unsafe("unknown", 1, 10, 1, 34)],
        name: "indexed access object",
      },
    ],
    valid: [
      {
        code: "let x: { [k: string]: string; a: unknown };",
        name: "unsafe property is not an index value",
      },
      { code: "let x: { a: unknown };", name: "no index signature" },
    ],
  }
)

ruleTester.run(
  "no-unsafe-dict-type: interface and class index signatures",
  noUnsafeDictionaryTypeRule,
  {
    invalid: [
      {
        code: "interface I { [k: string]: unknown }",
        errors: [unsafe("unknown", 1, 14, 1, 34)],
        name: "interface unknown signature",
      },
      {
        code: "interface I { [k: string]: object; [k: number]: {} }",
        errors: [
          unsafe("object", 1, 14, 1, 34),
          unsafe("empty-object", 1, 35, 1, 50),
        ],
        name: "each interface signature reports",
      },
      {
        code: "interface I { readonly [k: string]: string | unknown }",
        errors: [unsafe("union", 1, 14, 1, 52)],
        name: "readonly union signature",
      },
      {
        code: "interface I { [k: string]: Readonly<{ a?: never }> }",
        errors: [unsafe("empty-object", 1, 14, 1, 50)],
        name: "wrapped empty object signature",
      },
      {
        code: "class C { [k: string]: any; }",
        errors: [unsafe("any", 1, 10, 1, 27)],
        name: "class index signature",
      },
      {
        code: `interface Bag { [k: string]: unknown }
let x: Bag;`,
        errors: [unsafe("unknown", 1, 16, 1, 36)],
        name: "non-generic interface reports only at its declaration",
      },
    ],
    valid: [
      {
        code: "interface I { [k: string]: string }",
        name: "concrete interface signature",
      },
    ],
  }
)

ruleTester.run(
  "no-unsafe-dict-type: mapped types",
  noUnsafeDictionaryTypeRule,
  {
    invalid: [
      {
        code: "type M = { [K in string]: object };",
        errors: [unsafe("object", 1, 9, 1, 34)],
        name: "object mapped value",
      },
      {
        code: "type M = { [K in string]?: any };",
        errors: [unsafe("any", 1, 9, 1, 32)],
        name: "optional mapped value",
      },
      {
        code: 'type M = { readonly [K in "a" | "b"]: unknown };',
        errors: [unsafe("unknown", 1, 9, 1, 47)],
        name: "readonly mapped value over finite keys",
      },
    ],
    valid: [
      {
        code: "type M = { [K in string]: string };",
        name: "concrete mapped value",
      },
      {
        code: "type M = { [K in string] };",
        name: "mapped type without value",
      },
    ],
  }
)

ruleTester.run(
  "no-unsafe-dict-type: unions and intersections",
  noUnsafeDictionaryTypeRule,
  {
    invalid: [
      {
        code: "type A = Record<string, string | unknown>;",
        errors: [unsafe("union", 1, 9, 1, 41)],
        name: "partially unsafe union",
      },
      {
        code: "type A = Record<string, string | { a?: never }>;",
        errors: [unsafe("union", 1, 9, 1, 47)],
        name: "union with empty object",
      },
      {
        code: "type A = Record<string, NonNullable<any | string>>;",
        errors: [unsafe("union", 1, 9, 1, 50)],
        name: "wrapped union",
      },
      {
        code: "type A = Record<string, unknown & any>;",
        errors: [unsafe("any", 1, 9, 1, 38)],
        name: "any wins in all-unsafe intersection",
      },
      {
        code: "type A = Record<string, string & any>;",
        errors: [unsafe("any", 1, 9, 1, 37)],
        name: "any wins in partial intersection",
      },
      {
        code: "type A = Record<string, unknown & object>;",
        errors: [unsafe("unknown", 1, 9, 1, 41)],
        name: "all-unsafe intersection uses first member (unknown)",
      },
      {
        code: "type A = Record<string, object & unknown>;",
        errors: [unsafe("object", 1, 9, 1, 41)],
        name: "all-unsafe intersection uses first member (object)",
      },
      {
        code: "type A = Record<string, (string | unknown) & object>;",
        errors: [unsafe("union", 1, 9, 1, 52)],
        name: "intersection led by unsafe union",
      },
    ],
    valid: [
      {
        code: "type A = Record<string, string | number>;",
        name: "concrete union",
      },
      {
        code: "type A = Record<string, string & unknown>;",
        name: "partially unsafe intersection without any",
      },
    ],
  }
)

ruleTester.run(
  "no-unsafe-dict-type: built-in wrappers",
  noUnsafeDictionaryTypeRule,
  {
    invalid: [
      {
        code: "type A = Readonly<Record<string, unknown>>;",
        errors: [unsafe("unknown", 1, 9, 1, 42)],
        name: "Readonly dictionary reports once at the wrapper",
      },
      {
        code: "type A = Partial<Record<string, any>>;",
        errors: [unsafe("any", 1, 9, 1, 37)],
        name: "Partial dictionary",
      },
      {
        code: "type A = Required<{ [k: string]: object }>;",
        errors: [unsafe("object", 1, 9, 1, 42)],
        name: "Required type literal dictionary",
      },
      {
        code: "type A = NonNullable<Readonly<Record<string, {}>>>;",
        errors: [unsafe("empty-object", 1, 9, 1, 50)],
        name: "nested wrappers",
      },
      {
        code: "type A = Record<string, Readonly<unknown>>;",
        errors: [unsafe("unknown", 1, 9, 1, 42)],
        name: "wrapped value",
      },
      {
        code: "type A = Record<string, Partial<{}>>;",
        errors: [unsafe("empty-object", 1, 9, 1, 36)],
        name: "Partial empty object value",
      },
      {
        code: 'type A = Pick<Record<string, unknown>, "a">;',
        errors: [unsafe("unknown", 1, 9, 1, 43)],
        name: "Pick source dictionary",
      },
      {
        code: 'type A = Omit<{ [k: string]: any }, "a">;',
        errors: [unsafe("any", 1, 9, 1, 40)],
        name: "Omit source dictionary",
      },
      {
        code: "let x: Partial<Record<string, Record<string, any>>>;",
        errors: [unsafe("any", 1, 30, 1, 49)],
        name: "wrapper with safe outer value reports inner only",
      },
    ],
    valid: [
      {
        code: "type A = Partial<Record<string, string>>;",
        name: "wrapped concrete dictionary",
      },
      { code: "type A = Partial;", name: "wrapper without arguments" },
      { code: "type A = Pick;", name: "Pick without arguments" },
      {
        code: 'type A = Pick<{ a: unknown }, "a">;',
        name: "Pick of non-dictionary",
      },
      {
        code: "type A = Record<string, Required<string>>;",
        name: "wrapped concrete value",
      },
      {
        code: "type A = Record<string, NonNullable>;",
        name: "value wrapper without arguments",
      },
      {
        code: "type A = Record<string, Readonly>;",
        name: "Readonly value without arguments",
      },
    ],
  }
)

ruleTester.run(
  "no-unsafe-dict-type: local shadowing of built-ins",
  noUnsafeDictionaryTypeRule,
  {
    invalid: [
      {
        code: `type Readonly<T> = T;
type A = Readonly<Record<string, unknown>>;`,
        errors: [unsafe("unknown", 2, 9, 2, 42)],
        name: "local identity alias still resolves the dictionary",
      },
      {
        code: `type Readonly<T> = { value: T };
type A = Readonly<Record<string, unknown>>;`,
        errors: [unsafe("unknown", 2, 18, 2, 41)],
        name: "local non-dictionary wrapper reports inner Record",
      },
      {
        code: `type Pick<T, K> = { picked: K };
type A = Pick<Record<string, unknown>, "a">;`,
        errors: [unsafe("unknown", 2, 14, 2, 37)],
        name: "local Pick reports inner Record",
      },
      {
        code: `type Partial<T> = T;
type A = Record<string, Partial<unknown>>;`,
        errors: [unsafe("unknown", 2, 9, 2, 41)],
        name: "local identity value wrapper resolves through the alias",
      },
      {
        code: `function f() {
  type Record<K, V> = { key: K; value: V };
}
type A = Record<string, unknown>;`,
        errors: [unsafe("unknown", 4, 9, 4, 32)],
        name: "block-scoped Record does not shadow outer use",
      },
      {
        code: `let C = class Record<K, V> {};
type A = Record<string, unknown>;`,
        errors: [unsafe("unknown", 2, 9, 2, 32)],
        name: "class expression name only binds inside the class",
      },
    ],
    valid: [
      {
        code: `type Record<K, V> = { key: K; value: V };
type A = Record<string, unknown>;`,
        name: "local Record alias",
      },
      {
        code: `interface Record<K, V> { key: K; value: V }
type A = Record<string, unknown>;`,
        name: "local Record interface",
      },
      {
        code: `import type { Record } from "./types";
type A = Record<string, unknown>;`,
        name: "imported Record",
      },
      {
        code: `class Record<K, V> {}
type A = Record<string, unknown>;`,
        name: "local Record class",
      },
      {
        code: "function f<Record>(x: Record<string, unknown>) {}",
        name: "Record type parameter",
      },
      {
        code: `type NonNullable<T> = string;
type A = Record<string, NonNullable<unknown>>;`,
        name: "local NonNullable alias",
      },
      {
        code: `enum Partial { A }
type A = Record<string, Partial<unknown>>;`,
        name: "local Partial enum",
      },
    ],
  }
)

ruleTester.run(
  "no-unsafe-dict-type: value aliases",
  noUnsafeDictionaryTypeRule,
  {
    invalid: [
      {
        code: `type V = unknown;
type A = Record<string, V>;`,
        errors: [unsafe("unknown", 2, 9, 2, 26)],
        name: "unknown alias",
      },
      {
        code: `interface E {}
interface E {}
type A = Record<string, E>;`,
        errors: [unsafe("empty-object", 3, 9, 3, 26)],
        name: "merged empty interfaces",
      },
      {
        code: `type A = Record<string, V>;
type V = unknown;`,
        errors: [unsafe("unknown", 1, 9, 1, 26)],
        name: "forward declared alias",
      },
      {
        code: `type V = string | any;
type A = Record<string, V>;`,
        errors: [unsafe("union", 2, 9, 2, 26)],
        name: "union alias",
      },
      {
        code: `type V = W;
type W = object;
type A = Record<string, V>;`,
        errors: [unsafe("object", 3, 9, 3, 26)],
        name: "alias chain",
      },
      {
        code: `type V<T> = T | string;
type A = Record<string, V<unknown>>;`,
        errors: [unsafe("union", 2, 9, 2, 35)],
        name: "generic value alias with unsafe argument",
      },
      {
        code: `interface E {}
type A = Record<string, E>;`,
        errors: [unsafe("empty-object", 2, 9, 2, 26)],
        name: "empty interface",
      },
      {
        code: `interface E { a?: never }
type A = Record<string, E>;`,
        errors: [unsafe("empty-object", 2, 9, 2, 26)],
        name: "never-only interface",
      },
      {
        code: `interface E {}
type A = { [k: string]: E | string };`,
        errors: [unsafe("union", 2, 9, 2, 36)],
        name: "empty interface in union",
      },
      {
        code: `namespace N {
  type V = unknown;
  type A = Record<string, V>;
}
type B = Record<string, V>;`,
        errors: [unsafe("unknown", 3, 11, 3, 28)],
        name: "namespace-scoped alias",
      },
      {
        code: `function f() {
  type V = unknown;
  type A = Record<string, V>;
}
type B = Record<string, V>;`,
        errors: [unsafe("unknown", 3, 11, 3, 28)],
        name: "function-scoped alias",
      },
      {
        code: `switch (x) {
  case 1:
    type V = unknown;
    type A = Record<string, V>;
}`,
        errors: [unsafe("unknown", 4, 13, 4, 30)],
        name: "switch-scoped alias",
      },
      {
        code: `class C {
  static {
    type V = unknown;
    type A = Record<string, V>;
  }
}
type B = Record<string, V>;`,
        errors: [unsafe("unknown", 4, 13, 4, 30)],
        name: "static-block-scoped alias",
      },
    ],
    valid: [
      {
        code: `type V<T> = T | string;
type A = Record<string, V<number>>;`,
        name: "generic value alias with concrete argument",
      },
      {
        code: `type V<T> = T;
type A = Record<string, V>;`,
        name: "generic value alias missing required argument",
      },
      {
        code: `interface E { a?: never; b: string }
type A = Record<string, E>;`,
        name: "interface with concrete member",
      },
      {
        code: `interface Base { a: string }
interface E extends Base {}
type A = Record<string, E>;`,
        name: "empty interface with heritage",
      },
      {
        code: `interface E { a: string }
interface E {}
type A = Record<string, E>;`,
        name: "merged interfaces with a member",
      },
      {
        code: `interface E {}
class E {}
type A = Record<string, E>;`,
        name: "interface merged with class is ambiguous",
      },
      {
        code: `type V = V | string;
type A = Record<string, V>;`,
        name: "recursive union alias",
      },
      {
        code: `type V = V;
type A = Record<string, V>;`,
        name: "self-referential alias",
      },
      {
        code: `type V = unknown;
function f() {
  type V = string;
  type A = Record<string, V>;
}`,
        name: "inner alias shadows outer",
      },
      {
        code: `import type { V } from "./types";
type A = Record<string, V>;`,
        name: "imported value type",
      },
      {
        code: `declare module "m" {
  type V = unknown;
}
type A = Record<string, V>;`,
        name: "module-declaration-scoped alias",
      },
    ],
  }
)

ruleTester.run(
  "no-unsafe-dict-type: dictionary aliases",
  noUnsafeDictionaryTypeRule,
  {
    invalid: [
      {
        code: `type D = Record<string, unknown>;
type E = D;`,
        errors: [
          unsafe("unknown", 1, 9, 1, 32),
          unsafe("unknown", 2, 9, 2, 10),
        ],
        name: "alias of an unsafe dictionary alias reports again",
      },
      {
        code: `type A = { [k: string]: unknown };
type B = { [k: string]: A };`,
        errors: [
          unsafe("unknown", 1, 9, 1, 33),
          unsafe("unknown", 2, 24, 2, 25),
        ],
        name: "dictionary alias used as a value inside another alias",
      },
      {
        code: `type D = Record<string, unknown>;
let x: Partial<D>;
let y: Readonly<Pick<D, "a">>;`,
        errors: [unsafe("unknown", 1, 9, 1, 32)],
        name: "wrapped alias consumer reports only at the alias",
      },
      {
        code: `type D<T> = Record<string, unknown>;
let x: D<string>;`,
        errors: [unsafe("unknown", 1, 12, 1, 35)],
        name: "generic alias with concrete unsafe body reports only at the alias",
      },
      {
        code: `type D<T> = Record<string, T>;
let x: D<unknown>;
let y: D<string>;`,
        errors: [unsafe("unknown", 2, 7, 2, 17)],
        name: "generic alias with explicit unsafe argument",
      },
      {
        code: `type D<T> = Record<string, T>;
type E = D<any>;`,
        errors: [unsafe("any", 2, 9, 2, 15)],
        name: "generic alias argument any",
      },
      {
        code: `type D<T = unknown> = Record<string, T>;
type E = D;`,
        errors: [unsafe("unknown", 2, 9, 2, 10)],
        name: "default argument inside alias declaration",
      },
      {
        code: `type D<T, U = T> = Record<string, U>;
type E = D<any>;`,
        errors: [unsafe("any", 2, 9, 2, 15)],
        name: "default referring to earlier parameter",
      },
      {
        code: `type D<T> = Record<string, T>;
type E<U> = D<U>;
type F = E<object>;`,
        errors: [unsafe("object", 3, 9, 3, 18)],
        name: "argument threaded through alias chain",
      },
      {
        code: `type D<T> = { [K in string]: T };
type E = D<{}>;`,
        errors: [unsafe("empty-object", 2, 9, 2, 14)],
        name: "generic mapped alias",
      },
      {
        code: `type D<T> = { [k: string]: T };
type E = D<object>;`,
        errors: [unsafe("object", 2, 9, 2, 18)],
        name: "generic type literal alias",
      },
      {
        code: `type D<T> = Readonly<Record<string, T>>;
type E = D<unknown>;`,
        errors: [unsafe("unknown", 2, 9, 2, 19)],
        name: "generic wrapped alias",
      },
      {
        code: `type D<T> = T;
type A = D<Record<string, unknown>>;`,
        errors: [unsafe("unknown", 2, 9, 2, 35)],
        name: "identity alias around dictionary reports once",
      },
      {
        code: `type D<T = unknown> = Record<string, T>;
let x: D;`,
        errors: [unsafe("unknown", 2, 7, 2, 8)],
        name: "defaulted alias reports at plain use",
      },
    ],
    valid: [
      {
        code: `type D<T = unknown> = Record<string, T>;
let x: D<string>;`,
        name: "explicit argument overrides default",
      },
      {
        code: `type D<T> = Record<string, T>;
type E = D;`,
        name: "missing argument without default",
      },
      {
        code: `type D<T, U = T> = Record<string, U>;
type E = D<string>;`,
        name: "default referring to concrete earlier parameter",
      },
      {
        code: `type D = Record<string, string>;
let x: D;`,
        name: "concrete dictionary alias",
      },
      {
        code: "type R = Record<string, R>;",
        name: "recursive dictionary alias",
      },
      {
        code: `type A = B;
type B = A;
type C = Readonly<A>;`,
        name: "mutually recursive aliases",
      },
    ],
  }
)

ruleTester.run(
  "no-unsafe-dict-type: generic interfaces",
  noUnsafeDictionaryTypeRule,
  {
    invalid: [
      {
        code: `interface Bag<T> { [k: string]: T }
let x: Bag<unknown>;
let y: Bag<string>;`,
        errors: [unsafe("unknown", 2, 7, 2, 19)],
        name: "unsafe argument reports at use",
      },
      {
        code: `interface Bag<T = any> { [k: string]: T }
let x: Bag;`,
        errors: [unsafe("any", 2, 7, 2, 10)],
        name: "defaulted interface reports at plain use",
      },
      {
        code: `interface Bag<T> { [k: string]: unknown; item: T }
let x: Bag<string>;`,
        errors: [unsafe("unknown", 1, 19, 1, 40)],
        name: "concrete unsafe signature reports only at declaration",
      },
      {
        code: `interface Bag<T> { [k: string]: T; [k: number]: object }
let x: Bag<unknown>;`,
        errors: [
          unsafe("object", 1, 35, 1, 54),
          unsafe("unknown", 2, 7, 2, 19),
        ],
        name: "concrete and generic signatures report separately",
      },
      {
        code: `interface Bag<T> { [k: string]: T | string }
type A = Readonly<Bag<{}>>;`,
        errors: [unsafe("union", 2, 9, 2, 26)],
        name: "wrapped generic interface",
      },
      {
        code: `interface Bag<T> { [k: string]: T }
type D<U> = Bag<U>;
type E = D<any>;`,
        errors: [unsafe("any", 3, 9, 3, 15)],
        name: "generic interface through alias",
      },
    ],
    valid: [
      {
        code: `interface Bag<T> { [k: string]: T }
let x: Bag;`,
        name: "missing argument without default",
      },
      {
        code: `interface Bag<T> { item: T }
let x: Bag<unknown>;`,
        name: "generic interface without signatures",
      },
    ],
  }
)

ruleTester.run(
  "no-unsafe-dict-type: type parameter shadowing",
  noUnsafeDictionaryTypeRule,
  {
    invalid: [
      {
        code: `type K = unknown;
type M = { [P in string]: K };`,
        errors: [unsafe("unknown", 2, 9, 2, 29)],
        name: "different mapped key does not shadow",
      },
      {
        code: `type V = unknown;
type C<T> = T extends Array<infer V> ? never : Record<string, V>;`,
        errors: [unsafe("unknown", 2, 47, 2, 64)],
        name: "infer does not bind in false branch",
      },
      {
        code: `type V = unknown;
type C<T> = T extends Array<infer W> ? Record<string, V> : never;`,
        errors: [unsafe("unknown", 2, 39, 2, 56)],
        name: "different infer name does not shadow",
      },
    ],
    valid: [
      {
        code: `type V = unknown;
function f<V>(x: Record<string, V>) {}`,
        name: "function type parameter",
      },
      {
        code: `type V = unknown;
type A<V> = Record<string, V>;`,
        name: "alias type parameter",
      },
      {
        code: `type V = unknown;
interface I<V> { [k: string]: V }`,
        name: "interface type parameter",
      },
      {
        code: `type V = unknown;
class C<V> { [k: string]: V; }`,
        name: "class type parameter",
      },
      {
        code: `type K = unknown;
type M = { [K in string]: K };`,
        name: "mapped key in value",
      },
      {
        code: `type K = unknown;
type M = { [K in string as K]: string };`,
        name: "mapped key in name type",
      },
      {
        code: `type V = unknown;
type C<T> = T extends Array<infer V> ? Record<string, V> : never;`,
        name: "infer in true branch",
      },
      {
        code: `type V = unknown;
type C<T> = T extends Array<infer V> ? { [K in string]: V } : never;`,
        name: "infer in true branch through mapped type",
      },
    ],
  }
)

ruleTester.run("no-unsafe-dict-type: suppression", noUnsafeDictionaryTypeRule, {
  invalid: [
    {
      code: "function f<T = Record<string, unknown>>() {}",
      errors: [unsafe("unknown", 1, 15, 1, 38)],
      name: "type parameter default is not suppressed",
    },
    {
      code: "type D<T extends Record<string, object> = Record<string, object>> = T;",
      errors: [unsafe("object", 1, 42, 1, 64)],
      name: "only the default reports, not the constraint",
    },
    {
      code: "type A = Record<string, Record<string, unknown>>;",
      errors: [unsafe("unknown", 1, 24, 1, 47)],
      name: "safe outer dictionary reports inner",
    },
    {
      code: "type A = Record<string, unknown | Record<string, any>>;",
      errors: [unsafe("union", 1, 9, 1, 54)],
      name: "nested unsafe dictionary reports once",
    },
    {
      code: "let x: Record<string, Record<string, unknown> | unknown>;",
      errors: [unsafe("union", 1, 7, 1, 56)],
      name: "nested dictionary in reported union reports once",
    },
    {
      code: "let x: { [k: string]: unknown; nested: { [k: string]: any } };",
      errors: [unsafe("unknown", 1, 7, 1, 61)],
      name: "nested type literal inside reported literal",
    },
    {
      code: "let x: Record<string, { [k: string]: { a?: never } }>;",
      errors: [unsafe("empty-object", 1, 22, 1, 52)],
      name: "inner type literal reports when outer is safe",
    },
    {
      code: "let x: { [k: string]: unknown } | Record<string, any>;",
      errors: [unsafe("unknown", 1, 7, 1, 31), unsafe("any", 1, 34, 1, 53)],
      name: "sibling dictionaries report separately",
    },
    {
      code: "interface I { [k: string]: { [j: string]: any } }",
      errors: [unsafe("any", 1, 27, 1, 47)],
      name: "safe interface signature reports nested literal",
    },
    {
      code: "interface I { [k: string]: unknown | { [j: string]: any } }",
      errors: [unsafe("union", 1, 14, 1, 57)],
      name: "unsafe interface signature suppresses nested literal",
    },
    {
      code: `type D = Record<string, unknown>;
let x: D;`,
      errors: [unsafe("unknown", 1, 9, 1, 32)],
      name: "plain alias consumer",
    },
    {
      code: `type D = Record<string, unknown>;
let x: D | string;`,
      errors: [unsafe("unknown", 1, 9, 1, 32)],
      name: "plain alias consumer in union",
    },
    {
      code: `type D = Record<string, unknown>;
function f(x: D): D { return x; }`,
      errors: [unsafe("unknown", 1, 9, 1, 32)],
      name: "plain alias consumers in signature",
    },
    {
      code: `type D = Record<string, unknown>;
let x: Record<string, D>;`,
      errors: [unsafe("unknown", 1, 9, 1, 32)],
      name: "dictionary alias used as a value outside alias declarations",
    },
  ],
  valid: [
    {
      code: "function f<T extends Record<string, unknown>>(x: T) {}",
      name: "Record constraint",
    },
    {
      code: "function f<T extends { [k: string]: any }>(x: T) {}",
      name: "type literal constraint",
    },
    {
      code: "function f<T extends Readonly<Record<string, unknown>> | string>(x: T) {}",
      name: "nested constraint",
    },
    {
      code: "interface I<T extends Record<string, unknown>> { value: T }",
      name: "interface constraint",
    },
  ],
})
