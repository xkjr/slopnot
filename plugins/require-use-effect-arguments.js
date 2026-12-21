import { sourceMentions } from "../shared/source-text.js"

export const requireUseEffectArgumentsRule = {
  createOnce(context) {
    const localNames = new Set()
    const namespaces = new Set()
    let imported = false
    const report = (node, name) => {
      if (node.arguments.length < 2) {
        context.report({
          message: `${name} must be called with a second argument (dependency array).`,
          node,
        })
      }
    }
    return {
      before() {
        localNames.clear()
        namespaces.clear()
        imported = false
        return (
          sourceMentions(context.sourceCode, "Effect") ||
          sourceMentions(context.sourceCode, "\\")
        )
      },
      CallExpression(node) {
        if (!imported) {
          return
        }
        const callee = node.callee
        if (callee.type === "Identifier") {
          if (localNames.has(callee.name)) {
            report(node, callee.name)
          }
          return
        }
        if (callee.type !== "MemberExpression") {
          return
        }
        const { computed, object, property } = callee
        if (object.type !== "Identifier" || !namespaces.has(object.name)) {
          return
        }
        let member = null
        if (!computed && property.type === "Identifier") {
          member = property.name
        } else if (computed && property.type === "Literal") {
          member = property.value
        }
        if (member === "useEffect") {
          report(node, `${object.name}.useEffect`)
        }
      },

      ImportDeclaration(node) {
        if (node.source.value === "react") {
          for (const specifier of node.specifiers) {
            if (
              specifier.type === "ImportSpecifier" &&
              specifier.imported.name === "useEffect"
            ) {
              localNames.add(specifier.local.name)
              imported = true
            } else if (
              specifier.type === "ImportDefaultSpecifier" ||
              specifier.type === "ImportNamespaceSpecifier"
            ) {
              namespaces.add(specifier.local.name)
              imported = true
            }
          }
        }
      },
    }
  },
  meta: {
    fixable: false,
    hasSuggestions: false,
    type: "problem",
  },
}
