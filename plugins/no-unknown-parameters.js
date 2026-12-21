import {
  functionParameterBindingName,
  functionParameterTypeAnnotation,
} from "../shared/func-params.js"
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

/** The parameter a type guard or assertion signature narrows, if any. */
const narrowedParameterName = (node) => {
  const predicate = node.returnType?.typeAnnotation
  return predicate?.type === "TSTypePredicate" &&
    predicate.parameterName.type === "Identifier"
    ? predicate.parameterName.name
    : null
}

/** Ban unknown function inputs outside type guards; callers must pass a parsed domain type. */
export const noUnknownParametersRule = {
  createOnce(context) {
    const checkParameter = (parameter, annotation) => {
      const type = annotation.typeAnnotation
      if (resolvesToUnknown(type, typeEnvironment(context.sourceCode))) {
        context.report({
          data: {
            parameter: functionParameterBindingName(
              parameter,
              context.sourceCode
            ),
          },
          messageId: "unknownParameter",
          node: type,
        })
      }
    }

    const checkParameters = (node) => {
      const parameters = node.params
      if (parameters.length === 0) {
        return
      }
      const narrowed = narrowedParameterName(node)
      for (const parameter of parameters) {
        const annotation = functionParameterTypeAnnotation(parameter)
        if (
          annotation &&
          (narrowed === null ||
            functionParameterBindingName(parameter, context.sourceCode) !==
              narrowed)
        ) {
          checkParameter(parameter, annotation)
        }
      }
    }
    return {
      ArrowFunctionExpression: checkParameters,
      before() {
        return sourceMentions(context.sourceCode, "known")
      },
      FunctionDeclaration: checkParameters,
      FunctionExpression: checkParameters,
      TSCallSignatureDeclaration: checkParameters,
      TSConstructorType: checkParameters,
      TSConstructSignatureDeclaration: checkParameters,
      TSDeclareFunction: checkParameters,
      TSEmptyBodyFunctionExpression: checkParameters,
      TSFunctionType: checkParameters,
      TSMethodSignature: checkParameters,
    }
  },
  meta: {
    docs: {
      description:
        "Disallow unknown function parameters outside type guards; parse input at its boundary and accept the parsed domain type.",
    },
    messages: {
      unknownParameter:
        "Parameter `{{parameter}}` accepts `unknown`. Accept a named domain type; only a type guard (`value is T` / `asserts value is T`) may take `unknown`.",
    },
    type: "problem",
  },
}
