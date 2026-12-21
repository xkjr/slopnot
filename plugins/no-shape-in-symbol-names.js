// Words that only restate a value's runtime shape. Compared case-insensitively.
const shapeSuffixes = new Set([
  "arr",
  "array",
  "bool",
  "boolean",
  "dict",
  "dictionary",
  "fn",
  "func",
  "function",
  "int",
  "list",
  "map",
  "obj",
  "object",
  "set",
  "str",
  "string",
  "tuple",
])

// Hungarian-notation prefixes. Verbs such as list/map/set are deliberately absent.
const shapePrefixes = new Set([
  "arr",
  "bool",
  "dict",
  "fn",
  "func",
  "int",
  "obj",
  "str",
])

const shapeHint = new RegExp(
  `^[^A-Za-z0-9]*(?:${[...shapePrefixes].join("|")})|(?:${[...shapeSuffixes].join("|")})[^A-Za-z0-9]*$`,
  "iu"
)

const wordPattern = /[A-Z]?[a-z]+|[A-Z]+(?![a-z])|\d+/gu

/** Return the shape word a compound name starts or ends with, or null. */
function shapeWord(name) {
  if (!shapeHint.test(name)) {
    return null
  }
  const words = name.match(wordPattern)
  if (words === null || words.length < 2) {
    return null
  }
  const last = words.at(-1)
  if (shapeSuffixes.has(last.toLowerCase())) {
    return last
  }
  return shapePrefixes.has(words[0].toLowerCase()) ? words[0] : null
}

const functionValueTypes = new Set([
  "ArrowFunctionExpression",
  "ClassExpression",
  "FunctionExpression",
])

const functionSignatures = [
  "ArrowFunctionExpression",
  "FunctionDeclaration",
  "FunctionExpression",
  "TSCallSignatureDeclaration",
  "TSConstructorType",
  "TSConstructSignatureDeclaration",
  "TSDeclareFunction",
  "TSEmptyBodyFunctionExpression",
  "TSFunctionType",
  "TSMethodSignature",
].join(", ")

/** Ban value bindings named after their shape (userList, strName) instead of their meaning. */
export const noShapeInSymbolNamesRule = {
  createOnce(context) {
    const checkName = (node, name) => {
      const shape = shapeWord(name)
      if (shape !== null) {
        context.report({ data: { name, shape }, messageId: "shapeName", node })
      }
    }

    const checkPattern = (pattern) => {
      switch (pattern.type) {
        case "Identifier": {
          checkName(pattern, pattern.name)
          break
        }
        case "ObjectPattern": {
          for (const property of pattern.properties) {
            checkPattern(
              property.type === "RestElement"
                ? property.argument
                : property.value
            )
          }
          break
        }
        case "ArrayPattern": {
          for (const element of pattern.elements) {
            if (element !== null) {
              checkPattern(element)
            }
          }
          break
        }
        case "AssignmentPattern": {
          checkPattern(pattern.left)
          break
        }
        case "RestElement": {
          checkPattern(pattern.argument)
          break
        }
        case "TSParameterProperty": {
          checkPattern(pattern.parameter)
          break
        }
        default:
      }
    }

    const checkParameters = (node) => {
      for (const parameter of node.params) {
        checkPattern(parameter)
      }
    }

    const checkField = (node) => {
      if (
        node.computed ||
        (node.key.type !== "Identifier" &&
          node.key.type !== "PrivateIdentifier") ||
        (node.value !== null && functionValueTypes.has(node.value.type))
      ) {
        return
      }
      checkName(node.key, node.key.name)
    }

    return {
      CatchClause(node) {
        if (node.param !== null) {
          checkPattern(node.param)
        }
      },
      [functionSignatures]: checkParameters,
      PropertyDefinition: checkField,
      VariableDeclarator(node) {
        if (node.init === null || !functionValueTypes.has(node.init.type)) {
          checkPattern(node.id)
        }
      },
    }
  },
  meta: {
    docs: {
      description:
        "Disallow value names that encode their shape (userList, nameStr, strName); name values by what they mean.",
    },
    messages: {
      shapeName:
        "`{{name}}` names its shape (`{{shape}}`) instead of its meaning. The type already records the shape; name the value for what it holds (e.g. `users`, `usersById`).",
    },
    type: "suggestion",
  },
}
