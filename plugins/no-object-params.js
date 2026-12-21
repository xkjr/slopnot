import {
  functionParameterBindingName,
  functionParameterTypeAnnotation,
} from "../shared/func-params.js"
import { sourceMentions } from "../shared/source-text.js"
import { resolvedTypeMatches, typeEnvironment } from "../shared/type-alias.js"

const resolvesToObject = (type, environment) =>
  resolvedTypeMatches(type, environment, (resolved, matches) => {
    if (resolved.type === "TSObjectKeyword") {
      return true
    }
    if (resolved.type === "TSParenthesizedType") {
      return matches(resolved.typeAnnotation)
    }
    return resolved.type === "TSUnionType" && resolved.types.some(matches)
  })

/** Ban the broad object type on function inputs, including local aliases to object. */
export const noObjectParamsRule = {
  createOnce(context) {
    const checkParameter = (parameter, annotation) => {
      const type = annotation.typeAnnotation
      if (resolvesToObject(type, typeEnvironment(context.sourceCode))) {
        context.report({
          data: {
            parameter: functionParameterBindingName(
              parameter,
              context.sourceCode
            ),
          },
          messageId: "objectParameter",
          node: type,
        })
      }
    }

    const checkParameters = (node) => {
      for (const parameter of node.params) {
        const annotation = functionParameterTypeAnnotation(parameter)
        if (annotation) {
          checkParameter(parameter, annotation)
        }
      }
    }
    return {
      ArrowFunctionExpression: checkParameters,
      before() {
        return (
          sourceMentions(context.sourceCode, "bject") &&
          sourceMentions(context.sourceCode, "object")
        )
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
        "Disallow object function parameters; inputs must use an owner-provided type and be parsed at their boundary.",
    },
    messages: {
      objectParameter:
        "Parameter `{{parameter}}` uses the broad `object` type. Accept a named owner type; parse external input at its boundary before calling this function.",
    },
    type: "problem",
  },
}
