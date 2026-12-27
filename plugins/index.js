import { noArrayFilterMapRule } from "./no-array-filter-map.js"
import { noChainedTypeAssertsRule } from "./no-chained-type-asserts.js"
import { noConditionalEmptyObjectSpreadRule } from "./no-conditional-empty-object-spread.js"
import { noInstanceofRule } from "./no-instanceof.js"
import { noKnownValueWideningRule } from "./no-known-value-widening.js"
import { noModuleMockingRule } from "./no-module-mocking.js"
import { noObjectParamsRule } from "./no-object-params.js"
import { noReduceAccumulatorCopyRule } from "./no-reduce-accumulator-copy.js"
import { noReflectApplyRule } from "./no-reflect-apply.js"
import { noReflectGetRule } from "./no-reflect-get.js"
import { noRuntimeTypeofRule } from "./no-runtime-typeof.js"
import { noShapeInSymbolNamesRule } from "./no-shape-in-symbol-names.js"
import { noTernaryInJsxRule } from "./no-ternary-in-jsx.js"
import { noUnknownParametersRule } from "./no-unknown-parameters.js"
import { noUnknownReturnsRule } from "./no-unknown-returns.js"
import { noUnknownTypeAliasesRule } from "./no-unknown-type-aliases.js"
import { noUnsafeDictionaryTypeRule } from "./no-unsafe-dict-type.js"
import { noWidenThenAssertRule } from "./no-wide-then-assert.js"
import { requireUseEffectArgumentsRule } from "./require-use-effect-arguments.js"

export default {
  meta: { name: "slopless" },
  rules: {
    "no-array-filter-map": noArrayFilterMapRule,
    "no-chained-type-asserts": noChainedTypeAssertsRule,
    "no-conditional-empty-object-spread": noConditionalEmptyObjectSpreadRule,
    "no-instanceof": noInstanceofRule,
    "no-known-value-widening": noKnownValueWideningRule,
    "no-module-mocking": noModuleMockingRule,
    "no-object-params": noObjectParamsRule,
    "no-reduce-accumulator-copy": noReduceAccumulatorCopyRule,
    "no-reflect-apply": noReflectApplyRule,
    "no-reflect-get": noReflectGetRule,
    "no-runtime-typeof": noRuntimeTypeofRule,
    "no-shape-in-symbol-names": noShapeInSymbolNamesRule,
    "no-ternary-in-jsx": noTernaryInJsxRule,
    "no-unknown-parameters": noUnknownParametersRule,
    "no-unknown-returns": noUnknownReturnsRule,
    "no-unknown-type-aliases": noUnknownTypeAliasesRule,
    "no-unsafe-dict-type": noUnsafeDictionaryTypeRule,
    "no-wide-then-assert": noWidenThenAssertRule,
    "require-use-effect-arguments": requireUseEffectArgumentsRule,
  },
}
