/** Ban the runtime typeof operator; type queries (`typeof x` in type positions) are separate nodes. */
export const noRuntimeTypeofRule = {
  createOnce(context) {
    return {
      UnaryExpression(node) {
        if (node.operator === "typeof") {
          context.report({ messageId: "runtimeTypeof", node })
        }
      },
    }
  },
  meta: {
    docs: {
      description:
        "Disallow the runtime typeof operator; values should carry their type, and external input should be parsed at its boundary.",
    },
    messages: {
      runtimeTypeof:
        "Do not inspect values with runtime `typeof`. Give the value a precise type, use a discriminant, or parse external input into a domain type at its boundary.",
    },
    type: "problem",
  },
}
