export const requireUseEffectArgumentsRule = {
  create(context) {
    const useEffectNames = new Set()
    return {
      CallExpression(node) {
        let name = null
        if (node.callee.type === "Identifier") {
          name = node.callee.name
        } else if (node.callee.type === "MemberExpression") {
          const { computed, object, property } = node.callee
          let member = null
          if (!computed && property.type === "Identifier") {
            member = property.name
          } else if (computed && property.type === "Literal") {
            member = property.value
          }

          if (object.type === "Identifier" && member !== null) {
            name = `${object.name}.${member}`
          }
        }

        if (name && useEffectNames.has(name) && node.arguments.length < 2) {
          context.report({
            message: `${name} must be called with a second argument (dependency array).`,
            node,
          })
        }
      },

      ImportDeclaration(node) {
        if (node.source.value === "react") {
          for (const specifier of node.specifiers) {
            if (
              specifier.type === "ImportSpecifier" &&
              specifier.imported.name === "useEffect"
            ) {
              useEffectNames.add(specifier.local.name)
            } else if (
              specifier.type === "ImportDefaultSpecifier" ||
              specifier.type === "ImportNamespaceSpecifier"
            ) {
              useEffectNames.add(`${specifier.local.name}.useEffect`)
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
