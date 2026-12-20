import { noTernaryInJsxRule } from "../plugins/no-ternary-in-jsx.js"
import { tsxRuleTester } from "./rule-tester.js"

const ternaryInJsx = { messageId: "ternaryInJsx" }

tsxRuleTester.run("no-ternary-in-jsx", noTernaryInJsxRule, {
  invalid: [
    {
      code: "const view = <div>{ready ? <A /> : <B />}</div>;",
      errors: [
        { column: 19, endColumn: 40, line: 1, messageId: "ternaryInJsx" },
      ],
    },
    {
      code: "const view = <>{ready ? 'yes' : 'no'}</>;",
      errors: [ternaryInJsx],
      name: "fragment child",
    },
    {
      code: "const view = <div>{(ready ? <A /> : null)}</div>;",
      errors: [ternaryInJsx],
      name: "parenthesized ternary",
    },
    {
      code: "const view = <div>{a ? <A /> : b ? <B /> : <C />}</div>;",
      errors: [ternaryInJsx],
      name: "nested ternary reports once",
    },
    {
      code: "const view = <div>{show && (ready ? <A /> : <B />)}</div>;",
      errors: [ternaryInJsx],
      name: "ternary inside a logical child",
    },
    {
      code: "const view = <div>{format(ready ? 'a' : 'b')}</div>;",
      errors: [ternaryInJsx],
      name: "ternary as call argument in a child",
    },
    {
      code: "const view = <Outer><Inner>{x ? 1 : 2}</Inner>{y ? 3 : 4}</Outer>;",
      errors: [ternaryInJsx, ternaryInJsx],
      name: "ternaries in sibling and nested children",
    },
  ],
  valid: [
    "const view = <div>{ready && <A />}</div>;",
    "const view = ready ? <A /> : <B />;",
    "function App() { if (ready) { return <A />; } return <B />; }",
    {
      code: "const view = <div className={active ? 'on' : 'off'} />;",
      name: "attribute value",
    },
    {
      code: "const view = <div style={{ color: dark ? 'white' : 'black' }} />;",
      name: "nested in attribute value",
    },
    {
      code: "const view = <ul>{items.map((item) => item.done ? <Done /> : <Todo />)}</ul>;",
      name: "callback body is separate render logic",
    },
    {
      code: "const view = <ul>{items.map(function (item) { return item.done ? 1 : 2; })}</ul>;",
      name: "function expression body",
    },
    {
      code: "const content = ready ? <A /> : <B />; const view = <div>{content}</div>;",
      name: "ternary hoisted out of JSX",
    },
  ],
})
