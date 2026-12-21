export const noInstanceofRule = {
  createOnce(context) {
    return {
      BinaryExpression(node) {
        if (node.operator !== "instanceof") {
          return
        }
        const right = node.right
        if (
          right.type === "Identifier" &&
          (right.name.endsWith("Error") || right.name.endsWith("Exception"))
        ) {
          return
        }
        context.report({
          message: 'The "instanceof" operator is not allowed.',
          node,
        })
      },
    }
  },
}
