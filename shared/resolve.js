import { localBinding } from "./local-binding.js"

/** Resolve an identifier to its binding by walking lexical scopes upward. */
export function resolveVariable(sourceCode, identifier) {
  const local = localBinding(sourceCode, identifier)
  if (local !== undefined) {
    return local
  }
  let scope = sourceCode.getScope(identifier)
  while (scope !== null) {
    const variable = scope.set.get(identifier.name)
    if (variable !== undefined) {
      return variable
    }
    scope = scope.upper
  }
  return null
}
