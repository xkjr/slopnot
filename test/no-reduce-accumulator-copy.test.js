import { noReduceAccumulatorCopyRule } from "../plugins/no-reduce-accumulator-copy.js"
import { ruleTester } from "./rule-tester.js"

const error = { messageId: "accumulatorCopy" }

ruleTester.run("no-reduce-accumulator-copy", noReduceAccumulatorCopyRule, {
  invalid: [
    {
      code: "xs.reduce((acc, x) => Object.assign({}, acc, x), {});",
      errors: [{ ...error, column: 22, endColumn: 47, line: 1 }],
    },
    {
      code: "xs.reduce((acc, x) => Object.assign({}, x, acc), {});",
      errors: [error],
    },
    {
      code: "xs.reduce((acc, x) => Object.assign(({}), acc), {});",
      errors: [error],
    },
    {
      code: "xs.reduceRight((acc, x) => Object.assign({}, acc), {});",
      errors: [error],
    },
    { code: "xs.reduce((acc, x) => Array.from(acc), []);", errors: [error] },
    {
      code: "xs.reduce((acc, x) => Array.from(acc), init);",
      errors: [error],
      name: "Array.from ignores initial value",
    },
    { code: "xs.reduce((acc, x) => Array['from'](acc));", errors: [error] },
    { code: "xs.reduce((acc, x) => Array.from(acc as any));", errors: [error] },
    { code: "xs.reduce((acc, x) => acc.concat(x), []);", errors: [error] },
    { code: "xs.reduce((acc, x) => acc.slice(), []);", errors: [error] },
    { code: "xs.reduce((acc, x) => acc.toSorted(), []);", errors: [error] },
    { code: "xs.reduce((acc, x) => acc.toReversed(), []);", errors: [error] },
    {
      code: "xs.reduce((acc, x) => acc.toSpliced(0, 1), []);",
      errors: [error],
    },
    { code: "xs.reduce((acc, x) => acc.with(0, x), []);", errors: [error] },
    { code: "xs.reduce((acc, x) => acc['concat'](x), []);", errors: [error] },
    { code: "xs.reduce((acc, x) => acc?.concat(x), []);", errors: [error] },
    { code: "xs.reduce((acc, x) => (acc!).concat(x), []);", errors: [error] },
    { code: "xs.reduceRight((acc, x) => acc.concat(x), []);", errors: [error] },
    {
      code: "xs.reduce((acc, x) => acc.concat(x), [] as number[]);",
      errors: [error],
    },
    {
      code: "const init: number[] = [];\nxs.reduce((acc, x) => acc.concat(x), init);",
      errors: [error],
    },
    {
      code: "xs.reduce((acc, x) => acc.concat(x), [1].map(f));",
      errors: [error],
    },
    {
      code: "xs.reduce((acc, x) => { const a = acc; const b = a; return b.concat(x); }, []);",
      errors: [error],
    },
    {
      code: "xs.reduce((acc, x) => { const a = acc; return Object.assign({}, a); }, {});",
      errors: [error],
    },
    { code: "xs.reduce((acc = [], x) => acc.concat(x), []);", errors: [error] },
    {
      code: "xs.reduce(function (acc, x) { return acc.concat(x); }, []);",
      errors: [error],
    },
    { code: "xs.reduce(((acc, x) => acc.concat(x)), []);", errors: [error] },
    {
      code: "xs.reduce(((acc, x) => acc.concat(x)) as any, []);",
      errors: [error],
    },
    { code: "xs['reduce']((acc, x) => acc.concat(x), []);", errors: [error] },
    {
      code: "xs.reduce((acc, x) => { acc = acc.concat(x); return acc; }, []);",
      errors: [error],
      name: "accumulator reassigned to its own copy",
    },
    {
      code: "xs.reduce((acc, x) => { x.forEach(() => { acc.slice(); }); return acc; }, []);",
      errors: [error],
      name: "copy in a callback nested inside the reducer",
    },
    {
      code: "xs.reduce((acc, x) => x.reduce((inner, y) => acc.concat(y), 0), []);",
      errors: [error],
      name: "copy of the outer accumulator inside a nested reducer",
    },
  ],
  valid: [
    "xs.reduce((acc, x) => { acc.push(x); return acc; }, []);",
    "xs.reduce((acc, x) => [...acc, x], []);",
    "xs.reduce((acc, x) => acc.concat(x), {});",
    "xs.reduce((acc, x) => acc.concat(x));",
    "xs.reduce((acc, x) => acc.concat(x), init);",
    "let init = [];\nxs.reduce((acc, x) => acc.concat(x), init);",
    "xs.reduce((acc, x) => [].concat(acc), []);",
    "xs.reduce((acc, x) => x.concat(acc), []);",
    "xs.reduce((acc, x) => Object.assign(acc, x), {});",
    "xs.reduce((acc, x) => Object.assign({}, x), {});",
    "xs.reduce((acc, x) => Object.assign(), {});",
    "xs.reduce((acc, x) => Array.from(x), []);",
    "xs.reduce((acc, x) => Array.from(), []);",
    "const Object = { assign: (a, b) => b };\nxs.reduce((acc, x) => Object.assign({}, acc), {});",
    "const Array = { from: (a) => a };\nxs.reduce((acc, x) => Array.from(acc), []);",
    "xs.reduce((acc, x) => Foo.assign({}, acc), {});",
    "xs.reduce((acc, x) => globalThis.Array.from(acc), []);",
    "xs.reduce((acc, x) => acc.concat(x), [], extra);",
    "xs.reduce(init, (acc, x) => acc.concat(x));",
    "xs.reduce((acc, x) => { function f() { return acc.concat(x); } return f(); }, []);",
    "xs.reduce(([a], x) => a.concat(x), []);",
    "xs.reduce(({ a }, x) => Array.from(a), []);",
    "xs.reduce(() => Array.from(acc), []);",
    "xs.map((acc, x) => acc.concat(x), []);",
    "acc.concat(x);",
    "xs.reduce((acc, x) => { let a = acc; return a.concat(x); }, []);",
    "xs.reduce((acc, x) => { let a = acc; a = []; return Array.from(a); }, []);",
    {
      code: "xs.reduce((acc, x) => { function f() { return acc.slice(); } return acc; }, []);",
      name: "function declaration inside reducer",
    },
    "xs.reduce((acc, x) => acc.map(f), []);",
    "xs.reduce((acc, x) => acc[method](), []);",
    "const fn = (acc, x) => acc.concat(x);\nxs.reduce(fn, []);",
    "xs.reduce(make((acc, x) => acc.concat(x)), []);",
  ],
})
