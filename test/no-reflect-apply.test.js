import { noReflectApplyRule } from "../plugins/no-reflect-apply.js"
import { ruleTester } from "./rule-tester.js"

const error = { messageId: "reflectApply" }

ruleTester.run("no-reflect-apply", noReflectApplyRule, {
  invalid: [
    {
      code: "Reflect.apply(a, b);",
      errors: [{ ...error, column: 0, endColumn: 19, line: 1 }],
    },
    { code: "Reflect['apply'](a, b);", errors: [error] },
    { code: "Reflect?.apply(a, b);", errors: [error] },
    { code: "Reflect.apply?.(a, b);", errors: [error] },
    { code: "function f() { return Reflect.apply(a, b); }", errors: [error] },
    { code: "(Reflect.apply)(a, b);", errors: [error] },
    {
      code: "function f(out = Reflect.apply(a, b)) { const Reflect = {}; return out; }",
      errors: [error],
      name: "parameter default does not see a body-scoped shadow",
    },
  ],
  valid: [
    "const Reflect = { apply() {} };\nReflect.apply(a, b);",
    "function f(Reflect) { return Reflect.apply(a, b); }",
    "import { Reflect } from 'x';\nReflect.apply(a, b);",
    "Reflect.has(a, b);",
    "Reflect.apply;",
    "Reflect[method](a, b);",
    "Reflect[`apply`](a, b);",
    "Other.apply(a, b);",
    "apply(a, b);",
    "globalThis.Reflect.apply(a, b);",
    "class A extends B { constructor() { super(); } }",
    "(Reflect.apply as any)(a, b);",
    "function f(r) { const Reflect = { apply() {} }; return Reflect.apply(r); }",
  ],
})
