let cachedCall = null
let cachedName

export function calleeMethodName(call) {
  if (call !== cachedCall) {
    cachedCall = call
    const callee = call.callee
    if (callee.type !== "MemberExpression") {
      cachedName = undefined
    } else if (callee.computed) {
      const property = callee.property
      cachedName = property.type === "Literal" ? property.value : null
    } else {
      const property = callee.property
      cachedName = property.type === "Identifier" ? property.name : null
    }
  }
  return cachedName
}
