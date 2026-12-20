import { noInstanceofRule } from "../plugins/no-instanceof.js"
import { ruleTester } from "./rule-tester.js"

const message = 'The "instanceof" operator is not allowed.'

ruleTester.run("no-instanceof", noInstanceofRule, {
  invalid: [
    {
      code: "x instanceof Foo;",
      errors: [{ column: 0, endColumn: 16, line: 1, message }],
    },
    { code: "x instanceof Date;", errors: [{ message }] },
    { code: "x instanceof ns.FooError;", errors: [{ message }] },
    { code: "x instanceof ErrorLike;", errors: [{ message }] },
    { code: "x instanceof getError();", errors: [{ message }] },
    {
      code: "if (!(a instanceof A) && b instanceof B) {}",
      errors: [{ message }, { message }],
    },
  ],
  valid: [
    "x instanceof Error;",
    "x instanceof TypeError;",
    "x instanceof MyCustomError;",
    "x instanceof NotFoundException;",
    "x instanceof Exception;",
    // Current behavior: parentheses are not preserved in the AST, so a parenthesized Error name is allowed.
    { code: "x instanceof (FooError);", name: "parenthesized right" },
    "x in y;",
    "typeof x === 'object';",
  ],
})
