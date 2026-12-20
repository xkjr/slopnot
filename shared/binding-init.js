import { unwrapExpressionParentheses } from "./unwrap-expression.js"

function staticKeyName(key, computed) {
  if (computed) {
    return null
  }
  if (key.type === "Identifier") {
    return key.name
  }
  return key.type === "Literal" ? String(key.value) : null
}

/** Value written for `name` in an object literal, or null when spreads or computed keys make it uncertain. */
function objectPropertyValue(object, name) {
  let value = null
  for (const property of object.properties) {
    if (property.type !== "Property" || property.kind !== "init") {
      return null
    }
    const key = staticKeyName(property.key, property.computed)
    if (key === null) {
      return null
    }
    if (key === name) {
      value = property.value
    }
  }
  return value
}

/** Element at `index` of an array literal, or null when a hole or an earlier spread makes it uncertain. */
function arrayElementValue(array, index) {
  for (let position = 0; position <= index; position += 1) {
    const element = array.elements[position]
    if (
      element === null ||
      element === undefined ||
      element.type === "SpreadElement"
    ) {
      return null
    }
  }
  return array.elements[index]
}

/**
 * Walk `pattern` alongside its `source` expression (null once unknown).
 * Returns undefined when `name` is not bound in `pattern`, else its source or null.
 */
function patternSource(pattern, source, name) {
  if (pattern.type === "Identifier") {
    return pattern.name === name ? source : undefined
  }
  if (pattern.type === "AssignmentPattern" || pattern.type === "RestElement") {
    // A default may replace the source value; a rest element gathers several.
    const inner =
      pattern.type === "AssignmentPattern" ? pattern.left : pattern.argument
    return patternSource(inner, null, name)
  }
  const literal = source === null ? null : unwrapExpressionParentheses(source)
  if (pattern.type === "ObjectPattern") {
    const object = literal?.type === "ObjectExpression" ? literal : null
    for (const property of pattern.properties) {
      let found
      if (property.type === "RestElement") {
        found = patternSource(property, null, name)
      } else {
        const key = staticKeyName(property.key, property.computed)
        found = patternSource(
          property.value,
          object === null || key === null
            ? null
            : objectPropertyValue(object, key),
          name
        )
      }
      if (found !== undefined) {
        return found
      }
    }
    return undefined
  }
  if (pattern.type === "ArrayPattern") {
    const array = literal?.type === "ArrayExpression" ? literal : null
    for (const [index, element] of pattern.elements.entries()) {
      if (element === null) {
        continue
      }
      const found = patternSource(
        element,
        array === null ? null : arrayElementValue(array, index),
        name
      )
      if (found !== undefined) {
        return found
      }
    }
  }
  return undefined
}

/**
 * Expression that initializes binding `name` of a variable declarator.
 * Destructuring is followed into object and array literals only; returns null
 * when the binding's own value is not statically visible.
 */
export function bindingInitializer(declarator, name) {
  if (declarator.init === null) {
    return null
  }
  return patternSource(declarator.id, declarator.init, name) ?? null
}
