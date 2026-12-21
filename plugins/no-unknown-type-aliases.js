import { sourceMentions } from "../shared/source-text.js"
import { resolvedTypeMatches, typeEnvironment } from "../shared/type-alias.js"

const resolvesToUnknown = (type, environment) =>
  resolvedTypeMatches(type, environment, (resolved, matches) => {
    if (resolved.type === "TSUnknownKeyword") {
      return true
    }
    if (resolved.type === "TSParenthesizedType") {
      return matches(resolved.typeAnnotation)
    }
    return resolved.type === "TSUnionType" && resolved.types.some(matches)
  })

/** Ban named aliases that merely conceal TypeScript's unknown top type. */
export const noUnknownTypeAliasesRule = {
  createOnce(context) {
    return {
      before() {
        return sourceMentions(context.sourceCode, "known")
      },
      TSTypeAliasDeclaration(node) {
        if (
          !resolvesToUnknown(
            node.typeAnnotation,
            typeEnvironment(context.sourceCode)
          )
        ) {
          return
        }
        context.report({
          data: { alias: node.id.name },
          messageId: "unknownAlias",
          node: node.id,
        })
      },
    }
  },
  meta: {
    docs: {
      description:
        "Disallow type aliases whose resolved type is unknown; unknown must remain visible at an allowed boundary.",
    },
    messages: {
      unknownAlias:
        "Type alias `{{alias}}` hides `unknown`. Keep `unknown` explicit at the parsing boundary or on an allowed `cause` field; otherwise use the parsed owner type.",
    },
    type: "problem",
  },
}
