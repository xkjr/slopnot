import { noReflectGetRule } from "../plugins/no-reflect-get.js"
import { ruleTester } from "./rule-tester.js"

const error = { messageId: "reflectGet" }

ruleTester.run("no-reflect-get", noReflectGetRule, {
  invalid: [
    {
      code: "Reflect.get(a, b);",
      errors: [{ ...error, column: 0, endColumn: 17, line: 1 }],
    },
    { code: "Reflect['get'](a, b);", errors: [error] },
    { code: "Reflect?.get(a, b);", errors: [error] },
    { code: "Reflect.get?.(a, b);", errors: [error] },
    { code: "function f() { return Reflect.get(a, b); }", errors: [error] },
    { code: "(Reflect.get)(a, b);", errors: [error] },
  ],
  valid: [
    "const Reflect = { get() {} };\nReflect.get(a, b);",
    "function f(Reflect) { return Reflect.get(a, b); }",
    "import { Reflect } from 'x';\nReflect.get(a, b);",
    "Reflect.has(a, b);",
    "Reflect.get;",
    "Reflect[method](a, b);",
    "Reflect[`get`](a, b);",
    "Other.get(a, b);",
    "get(a, b);",
    "globalThis.Reflect.get(a, b);",
    "class A extends B { constructor() { super(); } }",
    "(Reflect.get as any)(a, b);",
  ],
})
