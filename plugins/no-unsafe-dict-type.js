import {
  classifyUnsafeDictionary,
  classifyUnsafeDictionaryValue,
  unwrapDictionaryWrappers,
} from "../shared/dict-types.js"
import { typeEnvironment, visibleTypeAlias } from "../shared/type-alias.js"

const typeNodeKinds = new Set([
  "JSDocNonNullableType",
  "JSDocNullableType",
  "JSDocUnknownType",
  "TSAnyKeyword",
  "TSArrayType",
  "TSBigIntKeyword",
  "TSBooleanKeyword",
  "TSConditionalType",
  "TSConstructorType",
  "TSFunctionType",
  "TSImportType",
  "TSIndexedAccessType",
  "TSInferType",
  "TSIntersectionType",
  "TSIntrinsicKeyword",
  "TSLiteralType",
  "TSMappedType",
  "TSNamedTupleMember",
  "TSNeverKeyword",
  "TSNullKeyword",
  "TSNumberKeyword",
  "TSObjectKeyword",
  "TSParenthesizedType",
  "TSStringKeyword",
  "TSSymbolKeyword",
  "TSTemplateLiteralType",
  "TSThisType",
  "TSTupleType",
  "TSTypeLiteral",
  "TSTypeOperator",
  "TSTypePredicate",
  "TSTypeQuery",
  "TSTypeReference",
  "TSUndefinedKeyword",
  "TSUnionType",
  "TSUnknownKeyword",
  "TSVoidKeyword",
])

function isTypeNode(node) {
  return typeNodeKinds.has(node.type)
}

function typeReferenceName(type) {
  return type.typeName.type === "Identifier" ? type.typeName.name : null
}

function isInsideTypeAliasDeclaration(node) {
  let current = node.parent
  while (current !== null && current.type !== "Program") {
    if (current.type === "TSTypeAliasDeclaration") {
      return true
    }
    current = current.parent
  }
  return false
}

/** A use, possibly behind built-in wrappers, of an alias whose own declaration already reports. */
function isReportedAliasConsumerUse(node, environment) {
  const reference = unwrapDictionaryWrappers(node, environment)
  if (reference.type !== "TSTypeReference") {
    return false
  }
  const name = typeReferenceName(reference)
  const alias =
    name === null ? null : visibleTypeAlias(name, reference, environment)
  return (
    alias !== null &&
    !isInsideTypeAliasDeclaration(node) &&
    classifyUnsafeDictionary(alias.typeAnnotation, environment) !== null
  )
}

function isInsideTypeParameterConstraint(node) {
  let child = node
  let parent = child.parent
  while (parent !== null && parent.type !== "Program") {
    if (parent.type === "TSTypeParameter" && parent.constraint === child) {
      return true
    }
    child = parent
    parent = child.parent
  }
  return false
}

function isSuppressed(node, environment) {
  if (isInsideTypeParameterConstraint(node)) {
    return true
  }
  if (isReportedAliasConsumerUse(node, environment)) {
    return true
  }
  let current = node.parent
  while (current !== null && current.type !== "Program") {
    if (
      isTypeNode(current) &&
      classifyUnsafeDictionary(current, environment) !== null
    ) {
      return true
    }
    if (
      current.type === "TSIndexSignature" &&
      current.parent.type !== "TSTypeLiteral" &&
      current.typeAnnotation &&
      classifyUnsafeDictionaryValue(
        current.typeAnnotation.typeAnnotation,
        environment
      ) !== null
    ) {
      return true
    }
    current = current.parent
  }
  return false
}

/** Disallow object-dictionary contracts whose direct value type is an unsafe escape hatch. */
export const noUnsafeDictionaryTypeRule = {
  createOnce(context) {
    const report = (node, value) => {
      context.report({ data: { value }, messageId: "unsafeDictionary", node })
    }
    const pending = []
    let indexed = false
    const defer = (node) => {
      pending.push(node)
    }
    const reportIfUnsafe = (node, environment) => {
      const unsafe = classifyUnsafeDictionary(node, environment)
      if (unsafe === null || isSuppressed(node, environment)) {
        return
      }
      report(node, unsafe.unsafeValue)
    }

    const checkIndex = (node, environment) => {
      const unsafe = classifyUnsafeDictionaryValue(
        node.typeAnnotation.typeAnnotation,
        environment
      )
      if (unsafe !== null) {
        report(node, unsafe.unsafeValue)
      }
    }
    return {
      after() {
        if (indexed) {
          const environment = typeEnvironment(context.sourceCode)
          for (const node of pending) {
            if (node.type === "TSIndexSignature") {
              checkIndex(node, environment)
            } else {
              reportIfUnsafe(node, environment)
            }
          }
        }
        pending.length = 0
      },
      before() {
        pending.length = 0
        indexed = false
      },
      TSIndexSignature(node) {
        indexed = true
        if (node.typeAnnotation && node.parent.type !== "TSTypeLiteral") {
          pending.push(node)
        }
      },
      TSMappedType(node) {
        indexed = true
        pending.push(node)
      },
      TSTypeLiteral: defer,
      TSTypeReference(node) {
        if (node.typeName.name === "Record") {
          indexed = true
        }
        pending.push(node)
      },
    }
  },
  meta: {
    docs: {
      description:
        "Disallow object-dictionary contracts whose direct value type is unknown, any, object, {}, or a union/alias containing one of those escape hatches.",
    },
    messages: {
      unsafeDictionary:
        "This dictionary's {{value}} value type gives callers no concrete value contract. Use an owner/schema-derived value type; parse external payloads before insertion.",
    },
    type: "problem",
  },
}
