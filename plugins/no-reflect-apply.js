import { calleeMethodName } from "../shared/callee.js"
import { isGlobalReflectMethodCall } from "../shared/reflect-method.js"
import { sourceMentions, unicodeEscape } from "../shared/source-text.js"

/** Ban Reflect.apply, which bypasses ordinary typed function calls. */
export const noReflectApplyRule = {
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
          calleeMethodName(node) === "apply" &&
          isGlobalReflectMethodCall(context.sourceCode, node.callee, "apply")
        ) {
          context.report({ messageId: "reflectApply", node })
        }
      },
    }
  },
  meta: {
    docs: {
      description:
        "Disallow Reflect.apply; call typed functions directly or model dynamic dispatch behind an interface.",
    },
    messages: {
      reflectApply:
        "Replace `Reflect.apply` with a typed function call. Model dynamic dispatch behind a named interface.",
    },
    type: "problem",
  },
}
