import { isReassigned } from "./local-binding.js"
import { resolveVariable } from "./resolve.js"

/** Unwrap syntax-only wrappers when inspecting array methods and accumulator references. */
export function unwrapArrayExpression(node) {
  while (
    node.type === "ParenthesizedExpression" ||
    node.type === "ChainExpression" ||
    node.type === "TSAsExpression" ||
    node.type === "TSTypeAssertion" ||
    node.type === "TSNonNullExpression" ||
    node.type === "TSSatisfiesExpression"
  ) {
    node = node.expression
  }
  return node
}

/** Resolve a local binding by scope, not by identifier spelling. */
export function resolveArrayBinding(sourceCode, node) {
  node = unwrapArrayExpression(node)
  if (node.type !== "Identifier") {
    return null
  }
  return resolveVariable(sourceCode, node)
}

/** Read static method names, including computed string literals, without evaluating expressions. */
export function arrayMethodTarget(node) {
  node = unwrapArrayExpression(node)
  if (node.type !== "MemberExpression") {
    return null
  }
  const property = node.property
  if (!node.computed && property.type === "Identifier") {
    return { name: property.name, object: node.object }
  }
  if (
    node.computed &&
    property.type === "Literal" &&
    property.value?.constructor === String
  ) {
    return { name: property.value, object: node.object }
  }
  return null
}

export function arrayMethodName(node) {
  let target = node
  if (target.type !== "MemberExpression") {
    target = unwrapArrayExpression(target)
    if (target.type !== "MemberExpression") {
      return null
    }
  }
  const property = target.property
  if (!target.computed) {
    return property.type === "Identifier" ? property.name : null
  }
  return property.type === "Literal" && property.value?.constructor === String
    ? property.value
    : null
}

const arrayProducers = new Set([
  "map",
  "filter",
  "flatMap",
  "slice",
  "concat",
  "toSorted",
  "toReversed",
  "toSpliced",
])

function isArrayAnnotation(type) {
  if (type.type === "TSArrayType" || type.type === "TSTupleType") {
    return true
  }
  if (type.type === "TSParenthesizedType") {
    return isArrayAnnotation(type.typeAnnotation)
  }
  if (type.type === "TSTypeOperator" && type.operator === "readonly") {
    return isArrayAnnotation(type.typeAnnotation)
  }
  return (
    type.type === "TSTypeReference" &&
    type.typeName.type === "Identifier" &&
    (type.typeName.name === "Array" || type.typeName.name === "ReadonlyArray")
  )
}

/** Recognize local array evidence; unknown receivers and iterator pipelines are deliberately excluded. */
export function isKnownArrayExpression(sourceCode, node, visited = new Set()) {
  node = unwrapArrayExpression(node)
  if (node.type === "ArrayExpression") {
    return true
  }
  if (node.type === "CallExpression") {
    const method = arrayMethodTarget(node.callee)
    return (
      method !== null &&
      arrayProducers.has(method.name) &&
      isKnownArrayExpression(sourceCode, method.object, visited)
    )
  }
  if (node.type !== "Identifier") {
    return false
  }
  const variable = resolveArrayBinding(sourceCode, node)
  if (variable === null || visited.has(variable)) {
    return false
  }
  visited.add(variable)
  return (
    isKnownArrayBinding(sourceCode, variable, visited) &&
    !isReassigned(sourceCode, variable)
  )
}

function isKnownArrayBinding(sourceCode, variable, visited) {
  for (const identifier of variable.identifiers) {
    const annotation = identifier.typeAnnotation?.typeAnnotation
    if (annotation !== undefined) {
      return isArrayAnnotation(annotation)
    }
  }
  for (const definition of variable.defs) {
    if (
      definition.type === "Variable" &&
      definition.node.type === "VariableDeclarator" &&
      definition.node.id.type === "Identifier" &&
      definition.node.init !== null &&
      definition.node.parent.type === "VariableDeclaration" &&
      definition.node.parent.kind === "const"
    ) {
      return isKnownArrayExpression(sourceCode, definition.node.init, visited)
    }
  }
  return false
}
