import { RuleTester } from "oxlint/plugins-dev"
import { describe, it } from "vitest"

RuleTester.describe = describe
RuleTester.it = it

/** Rule tester parsing every case as a TypeScript module. */
export const ruleTester = new RuleTester({
  languageOptions: { parserOptions: { lang: "ts" }, sourceType: "module" },
})

/** Rule tester parsing every case as a TSX module. */
export const tsxRuleTester = new RuleTester({
  languageOptions: { parserOptions: { lang: "tsx" }, sourceType: "module" },
})

/** Rule tester parsing every case as a plain JavaScript module. */
export const jsRuleTester = new RuleTester({
  languageOptions: { parserOptions: { lang: "js" }, sourceType: "module" },
})
