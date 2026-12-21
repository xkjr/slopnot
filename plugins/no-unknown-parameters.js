import {
  functionParameterBindingName,
  functionParameterTypeAnnotation,
} from "../shared/func-params.js"
import { withTypeBindings, resolvedTypeMatches } from "../shared/type-alias.js"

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
    const checkParameter = (parameter, environment) => {
      const type = functionParameterTypeAnnotation(parameter).typeAnnotation
      if (resolvesToUnknown(type, environment)) {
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

    return withTypeBindings(context, (defer) => {
      const checkParameters = (node) => {
        const narrowed = narrowedParameterName(node)
        for (const parameter of node.params) {
          if (
            functionParameterTypeAnnotation(parameter) &&
            (narrowed === null ||
              functionParameterBindingName(parameter, context.sourceCode) !==
                narrowed)
          ) {
            defer(checkParameter, parameter)
          }
        }
      }
      return {
        ArrowFunctionExpression: checkParameters,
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
    })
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
