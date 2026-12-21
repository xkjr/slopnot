// Visitor-key fields hold a child node, an array of nodes, or nothing.
function isNode(value) {
  return value?.type !== undefined
}

function hasInferTypeParameter(node, name, visitorKeys) {
  if (node.type === "TSInferType" && node.typeParameter.name.name === name) {
    return true
  }
  for (const key of visitorKeys[node.type] ?? []) {
    const value = node[key]
    if (isNode(value) && hasInferTypeParameter(value, name, visitorKeys)) {
      return true
    }
    if (
      Array.isArray(value) &&
      value.some(
        (child) =>
          isNode(child) && hasInferTypeParameter(child, name, visitorKeys)
      )
    ) {
      return true
    }
  }
  return false
}

/** Check the type parameters introduced at this step of a lexical scope walk. */
export function bindsTypeParameter(node, child, name, visitorKeys) {
  const parameters = node.typeParameters?.params
  if (parameters !== undefined) {
    for (const parameter of parameters) {
      if (parameter.name.name === name) {
        return true
      }
    }
  }
  const type = node.type
  if (type === "TSMappedType") {
    return (
      (child === node.nameType || child === node.typeAnnotation) &&
      node.key.name === name
    )
  }
  return (
    type === "TSConditionalType" &&
    child === node.trueType &&
    hasInferTypeParameter(node.extendsType, name, visitorKeys)
  )
}
