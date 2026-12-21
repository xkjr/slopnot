import { calleeMethodName } from "../shared/callee.js"
import { isGlobalReflectMethodCall } from "../shared/reflect-method.js"
import { sourceMentions, unicodeEscape } from "../shared/source-text.js"

/** Ban Reflect.get, which bypasses ordinary property access and useful type evidence. */
export const noReflectGetRule = {
  createOnce(context) {
    return {
      before() {
        return (
          sourceMentions(context.sourceCode, "Reflec") ||
          sourceMentions(context.sourceCode, unicodeEscape)
        )
      },
      CallExpression(node) {
        if (
          calleeMethodName(node) === "get" &&
          isGlobalReflectMethodCall(context.sourceCode, node.callee, "get")
        ) {
          context.report({ messageId: "reflectGet", node })
        }
      },
    }
  },
  meta: {
    docs: {
      description:
        "Disallow Reflect.get; use typed property access or parse dynamic input into a domain type.",
    },
    messages: {
      reflectGet:
        "Replace `Reflect.get` with typed property access. Parse dynamic input into a named domain type before reading it.",
    },
    type: "problem",
  },
}
