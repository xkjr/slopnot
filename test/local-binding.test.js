import { isReassigned, localBinding } from "../shared/local-binding.js"
import { ruleTester } from "./rule-tester.js"

const starts = (identifiers) =>
  identifiers
    .map((identifier) => identifier.start)
    .sort((left, right) => left - right)
    .join(",")

const isScopeReassigned = (variable) =>
  variable.references.some(
    (reference) => reference.isWrite() && !reference.init
  )

// Oracle: every reference the local index resolves must match the scope manager.
const agreesWithScopeManager = {
  create(context) {
    return {
      "Program:exit"(program) {
        const sourceCode = context.sourceCode
        let resolved = 0
        for (const scope of sourceCode.scopeManager.scopes) {
          for (const reference of scope.references) {
            const identifier = reference.identifier
            const local = localBinding(sourceCode, identifier)
            if (local === undefined) {
              continue
            }
            resolved += 1
            const expected = reference.resolved
            const report = (message) =>
              context.report({ message, node: identifier })
            if (expected === null || expected.defs.length === 0) {
              if (local !== null) {
                report(`resolved locally, but the scope manager has no binding`)
              }
            } else if (local === null) {
              report(`unresolved locally, but the scope manager binds it`)
            } else if (
              starts(local.identifiers) !== starts(expected.identifiers)
            ) {
              report(
                `bound at ${starts(local.identifiers)}, scope manager says ${starts(expected.identifiers)}`
              )
            } else if (
              isReassigned(sourceCode, local) !== isScopeReassigned(expected)
            ) {
              report(`reassignment disagrees with the scope manager`)
            }
          }
        }
        if (resolved === 0) {
          context.report({
            message: "no reference took the local path",
            node: program,
          })
        }
      },
    }
  },
}

ruleTester.run("local-binding", agreesWithScopeManager, {
  invalid: [],
  valid: [
    {
      code: "import { b } from 'x'; function f(a = b) { const b = 1; return a + b; }",
      name: "parameter default skips body declarations",
    },
    {
      code: "const c = 1; function f({ a = c }, [d = c]) { let c = 2; return a + d + c; }",
      name: "destructured parameter defaults skip body declarations",
    },
    {
      code: "type K = { a: 1 }; function f() { const K = 1; const v: K = { a: 1 }; return [K, v]; }",
      name: "a value does not shadow a type",
    },
    {
      code: "namespace N { export type T = 1 } function f() { const N = 1; const v: N.T = 1; return [N, v]; }",
      name: "a value does not shadow a qualified type name",
    },
    {
      code: "interface I {} function f() { const I = 1; class C implements I {} return [I, C]; }",
      name: "implements clauses name types",
    },
    {
      code: "const x = 1; function f() { const y: typeof x = x; return y; }",
      name: "typeof names a value",
    },
    {
      code: "let a = 1; { let a = 2; a += 1; } a = 3; export { a };",
      name: "block shadowing and writes",
    },
    {
      code: "let e = 1; try { e = 2; } catch (e) { e = 3; } export { e };",
      name: "catch parameter",
    },
    {
      code: "const xs = [1]; let x; for (const x of xs) { x; } for (x of xs) {} export { x };",
      name: "for-of declaration and assignment target",
    },
    {
      code: "let i = 0; for (let i = 0; i < 3; i++) {} i++; export { i };",
      name: "for statement scope and update expressions",
    },
    {
      code: "let v = 1; switch (v) { case 1: { let v = 2; v = 3; } } export { v };",
      name: "switch scope",
    },
    {
      code: "class A { static self = A; m() { return A; } } export const B = class C { m() { return C; } };",
      name: "class names",
    },
    {
      code: "export const f = function g(n) { return n ? g(n - 1) : f; };",
      name: "named function expression",
    },
    {
      code: "import d, { a as b } from 'x'; import * as ns from 'y'; export const v = [d, b, ns];",
      name: "import bindings",
    },
    {
      code: "enum E { A } namespace N { export const n = E.A; } export const v = [E, N];",
      name: "enums and namespaces",
    },
    {
      code: "let a = 1, b = 2, c = { d: 3 }; [a, b] = [b, a]; ({ d: c } = c); ({ b = 1 } = {}); export { a, b, c };",
      name: "destructuring assignment",
    },
    {
      code: "let a = 1, b = 2, c = 3, d = 4; (a as number) = 2; b! = 3; c ||= 4; d **= 2; export { a, b, c, d };",
      name: "TypeScript-wrapped and compound assignment",
    },
    {
      code: "function f() { let n = 0; return () => { n += 1; return n; }; } export { f };",
      name: "closure write",
    },
    {
      code: "const arguments_ = 1; function f() { return () => arguments_; } export { f };",
      name: "arrow functions inside functions",
    },
  ],
})
