import { noConditionalEmptyObjectSpreadRule } from "../plugins/no-conditional-empty-object-spread.js"
import { ruleTester } from "./rule-tester.js"

const avoid = { messageId: "avoid" }

ruleTester.run(
  "no-conditional-empty-object-spread",
  noConditionalEmptyObjectSpreadRule,
  {
    invalid: [
      {
        code: "const x = { ...(flag ? { a: 1 } : {}) };",
        errors: [{ column: 12, endColumn: 37, endLine: 1, line: 1, ...avoid }],
        name: "empty object in alternate",
      },
      {
        code: "const x = { ...(flag ? {} : { a: 1 }) };",
        errors: [avoid],
        name: "empty object in consequent",
      },
      {
        code: "const x = { ...(flag ? {} : {}) };",
        errors: [avoid],
        name: "empty object in both branches reported once",
      },
      {
        code: "const x = { ...flag ? { a: 1 } : {} };",
        errors: [avoid],
        name: "unparenthesized conditional",
      },
      {
        code: "const x = { ...((flag ? { a: 1 } : {})) };",
        errors: [avoid],
        name: "doubly parenthesized conditional",
      },
      {
        code: "const x = { a: 1, ...(flag ? other : {}), b: 2 };",
        errors: [{ column: 18, line: 1, ...avoid }],
        name: "non-object consequent with empty alternate",
      },
      {
        code: "const x = { ...(a ? { b: 1 } : {}), ...(c ? {} : { d: 2 }) };",
        errors: [
          { column: 12, ...avoid },
          { column: 36, ...avoid },
        ],
        name: "multiple offending spreads",
      },
      {
        code: "const x = { outer: { ...(flag ? { a: 1 } : {}) } };",
        errors: [avoid],
        name: "nested object literal",
      },
      {
        code: "const x = { ...(a ? { ...(b ? { c: 1 } : {}) } : {}) };",
        errors: [
          { column: 12, ...avoid },
          { column: 22, ...avoid },
        ],
        name: "nested conditional spreads both reported",
      },
      {
        code: "call({ ...(flag ? { a: 1 } : {}) });",
        errors: [avoid],
        name: "object literal passed as argument",
      },
      {
        code: "const x = { ...(flag ? ({}) : { a: 1 }) };",
        errors: [avoid],
        name: "parenthesized empty object branch",
      },
    ],
    valid: [
      {
        code: "const x = { ...(flag ? { a: 1 } : null) };",
        name: "null alternate",
      },
      {
        code: "const x = { ...(flag ? { a: 1 } : undefined) };",
        name: "undefined alternate",
      },
      {
        code: "const x = { ...(flag ? { a: 1 } : { b: 2 }) };",
        name: "both branches non-empty",
      },
      {
        code: "const x = { ...(flag && { a: 1 }) };",
        name: "logical spread",
      },
      { code: "const x = { ...{} };", name: "unconditional empty spread" },
      { code: "const x = { ...other };", name: "identifier spread" },
      {
        code: "const x = [...(flag ? [1] : [])];",
        name: "array spread with empty array",
      },
      {
        code: "const x = [...(flag ? { a: 1 } : {})];",
        name: "array spread with empty object is not an object spread",
      },
      {
        code: "call(...(flag ? [1] : {}));",
        name: "call argument spread",
      },
      {
        code: "new Thing(...(flag ? [1] : {}));",
        name: "new argument spread",
      },
      {
        code: "const { ...rest } = flag ? {} : { a: 1 };",
        name: "rest pattern is not a spread element",
      },
      {
        code: "const x = { ...(flag ? { ...{} } : null) };",
        name: "empty object nested inside non-empty branch",
      },
      {
        code: "const x = { ...(flag ? { a: 1 } : (other ? {} : null)) };",
        name: "nested conditional in branch is not inspected",
      },
      {
        code: "const x = { ...(flag ? {} as Foo : null) };",
        name: "asserted empty object is not an empty object expression",
      },
      {
        code: "const x = flag ? {} : { a: 1 };",
        name: "conditional empty object without spread",
      },
    ],
  }
)
