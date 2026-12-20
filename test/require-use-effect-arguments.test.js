import { requireUseEffectArgumentsRule } from "../plugins/require-use-effect-arguments.js"
import { tsxRuleTester } from "./rule-tester.js"

const message = (name) =>
  `${name} must be called with a second argument (dependency array).`

tsxRuleTester.run(
  "require-use-effect-arguments",
  requireUseEffectArgumentsRule,
  {
    invalid: [
      {
        code: "import { useEffect } from 'react';\nuseEffect(() => {});",
        errors: [
          { column: 0, endColumn: 19, line: 2, message: message("useEffect") },
        ],
      },
      {
        code: "import { useEffect } from 'react';\nuseEffect();",
        errors: [{ message: message("useEffect") }],
      },
      {
        code: "import { useEffect as ue } from 'react';\nue(() => {});",
        errors: [{ message: message("ue") }],
      },
      {
        code: "import React from 'react';\nReact.useEffect(() => {});",
        errors: [{ message: message("React.useEffect") }],
      },
      {
        code: "import React from 'react';\nReact['useEffect'](() => {});",
        errors: [{ message: message("React.useEffect") }],
      },
      {
        code: "import * as React from 'react';\nReact.useEffect(() => {});",
        errors: [{ message: message("React.useEffect") }],
        name: "namespace import",
      },
      {
        code: "import R, { useEffect } from 'react';\nR.useEffect(f);\nuseEffect(f);",
        errors: [
          { message: message("R.useEffect") },
          { message: message("useEffect") },
        ],
      },
    ],
    valid: [
      "import { useEffect } from 'react';\nuseEffect(() => {}, []);",
      "import { useEffect } from 'react';\nuseEffect(() => {}, [a], extra);",
      "import { useEffect as ue } from 'react';\nuseEffect(() => {});",
      "import React from 'react';\nuseEffect(() => {});",
      "import React from 'react';\nReact.useEffect(() => {}, []);",
      "import React from 'react';\nReact[useEffect](() => {});",
      "import * as React from 'react';\nReact.useEffect(() => {}, []);",
      "import { useEffect } from 'preact/hooks';\nuseEffect(() => {});",
      "import React from 'preact';\nReact.useEffect(() => {});",
      "useEffect(() => {});",
      "React.useEffect(() => {});",
      "import { useLayoutEffect } from 'react';\nuseLayoutEffect(() => {});",
    ],
  }
)
