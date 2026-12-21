import { localBinding } from "./local-binding.js"
import { resolveVariable } from "./resolve.js"

function isGlobalReflect(sourceCode, expression) {
  if (expression.type !== "Identifier" || expression.name !== "Reflect") {
    return false
  }
  const local = localBinding(sourceCode, expression)
  if (local === null) {
    return true
  }
  if (
    local !== undefined &&
    local.defs.some((definition) => definition.type !== "Type")
  ) {
    return false
  }
  if (sourceCode.isGlobalReference(expression)) {
    return true
  }
  const variable = resolveVariable(sourceCode, expression)
  return variable === null || variable.defs.length === 0
}

/** Reports whether a call target names one method on the global Reflect object. */
export function isGlobalReflectMethodCall(sourceCode, callee, methodName) {
  if (
    !("property" in callee) ||
    !("object" in callee) ||
    !("computed" in callee)
  ) {
    return false
  }
  const property = callee.property
  const named = callee.computed
    ? property.type === "Literal" && property.value === methodName
    : property.type === "Identifier" && property.name === methodName
  return named && isGlobalReflect(sourceCode, callee.object)
}
