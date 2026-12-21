import { noArrayFilterMapRule } from "../plugins/no-array-filter-map.js"
import { ruleTester } from "./rule-tester.js"

const filterFirst = {
  data: { first: "filter", second: "map" },
  messageId: "arrayFilterMap",
}
const mapFirst = {
  data: { first: "map", second: "filter" },
  messageId: "arrayFilterMap",
}

ruleTester.run("no-array-filter-map", noArrayFilterMapRule, {
  invalid: [
    {
      code: "[1, 2].filter(f).map(g);",
      errors: [{ ...filterFirst, column: 0, endColumn: 23, line: 1 }],
    },
    { code: "[1, 2].map(f).filter(g);", errors: [mapFirst] },
    {
      code: "const xs = [1];\nxs.filter(f).map(g);",
      errors: [{ ...filterFirst, column: 0, line: 2 }],
    },
    {
      code: "const xs = [1];\nconst ys = xs;\nys.map(f).filter(g);",
      errors: [mapFirst],
    },
    {
      code: "declare const xs: number[];\nxs.filter(f).map(g);",
      errors: [filterFirst],
    },
    {
      code: "declare const xs: Array<number>;\nxs.filter(f).map(g);",
      errors: [filterFirst],
    },
    {
      code: "declare const xs: ReadonlyArray<number>;\nxs.filter(f).map(g);",
      errors: [filterFirst],
    },
    {
      code: "declare const xs: readonly number[];\nxs.filter(f).map(g);",
      errors: [filterFirst],
    },
    {
      code: "declare const xs: [number, string];\nxs.filter(f).map(g);",
      errors: [filterFirst],
    },
    {
      code: "declare const xs: (number[]);\nxs.filter(f).map(g);",
      errors: [filterFirst],
    },
    {
      code: "function h(xs: number[]) { return xs.map(f).filter(g); }",
      errors: [mapFirst],
    },
    {
      code: "let xs: number[] = [];\nxs.filter(f).map(g);",
      errors: [filterFirst],
      name: "annotated let without reassignment",
    },
    { code: "[1].slice().filter(f).map(g);", errors: [filterFirst] },
    {
      code: "[1].concat([2]).toSorted().toReversed().toSpliced(0).flatMap(f).filter(f).map(g);",
      errors: [filterFirst],
    },
    {
      code: "[1].map(a).filter(f).map(g);",
      errors: [filterFirst, mapFirst],
      name: "map-filter-map reports both pairs",
    },
    { code: "[1]['filter'](f)['map'](g);", errors: [filterFirst] },
    { code: "[1]?.filter(f)?.map(g);", errors: [filterFirst] },
    { code: "([1].filter(f)).map(g);", errors: [filterFirst] },
    { code: "([1].filter(f) as number[]).map(g);", errors: [filterFirst] },
    { code: "[1].filter(f)!.map(g);", errors: [filterFirst] },
    {
      code: "([1].filter(f) satisfies number[]).map(g);",
      errors: [filterFirst],
    },
    { code: "(<number[]>[1].filter(f)).map(g);", errors: [filterFirst] },
    { code: "([1] as number[]).filter(f).map(g);", errors: [filterFirst] },
    {
      code: "([1].filter(f).map as any)(g);",
      errors: [filterFirst],
      name: "wrapped outer callee",
    },
  ],
  valid: [
    "xs.filter(f).map(g);",
    "declare const xs: Set<number>;\nxs.filter(f).map(g);",
    "declare const xs: any;\nxs.filter(f).map(g);",
    "let xs = [1];\nxs.filter(f).map(g);",
    "let xs = [1];\nxs = [2];\nxs.filter(f).map(g);",
    "let xs: number[] = [];\nxs = [];\nxs.filter(f).map(g);",
    "var xs = [1];\nxs.filter(f).map(g);",
    "const xs = foo();\nxs.filter(f).map(g);",
    "const { xs } = { xs: [1] };\nxs.filter(f).map(g);",
    "[1].values().filter(f).map(g).toArray();",
    "[1].filter(f).filter(g);",
    "[1].map(f).map(g);",
    "[1].filter(f).forEach(g);",
    "[1].flatMap(f).map(g);",
    "[1].filter(f);",
    "[1][method](f).map(g);",
    "[1].filter(f)[0].map(g);",
    "[1].sort().filter(f).map(g);",
    "map(filter(xs));",
    "const a = b;\nconst b = a;\na.filter(f).map(g);",
    {
      code: "function h(xs) { return xs.filter(f).map(g); }",
      name: "unannotated parameter",
    },
    {
      code: "function h(xs: Iterable<number>) { return xs.filter(f).map(g); }",
      name: "non-array annotation",
    },
  ],
})
