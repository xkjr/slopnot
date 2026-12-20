const functionTypes = new Set([
  "ArrowFunctionExpression",
  "FunctionDeclaration",
  "FunctionExpression",
])

const jsxChildParentTypes = new Set(["JSXElement", "JSXFragment"])

/**
 * Whether the ternary is rendered as part of a JSX child expression and is
 * the outermost ternary there. Function bodies and attribute values end the search.
 */
function isOutermostTernaryInJsxChild(node) {
  let current = node.parent
  while (current) {
    if (
      current.type === "ConditionalExpression" ||
      functionTypes.has(current.type)
    ) {
      return false
    }
    if (current.type === "JSXExpressionContainer") {
      return jsxChildParentTypes.has(current.parent.type)
    }
    current = current.parent
  }
  return false
}

/** Ban ternaries rendered inside JSX children. */
export const noTernaryInJsxRule = {
  createOnce(context) {
    return {
      ConditionalExpression(node) {
        if (isOutermostTernaryInJsxChild(node)) {
          context.report({ messageId: "ternaryInJsx", node })
        }
      },
    }
  },
  meta: {
    docs: {
      description: "Disallow ternary expressions inside JSX children.",
    },
    messages: {
      ternaryInJsx:
        "Move this ternary out of the JSX: assign the branch to a variable, return early, or extract a component.",
    },
    type: "suggestion",
  },
}
