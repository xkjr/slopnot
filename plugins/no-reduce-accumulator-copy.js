import {
  arrayMethodName,
  arrayMethodTarget,
  isKnownArrayExpression,
  resolveArrayBinding,
  unwrapArrayExpression,
} from "../shared/array-method.js"
import { calleeMethodName } from "../shared/callee.js"
import { isReassigned } from "../shared/local-binding.js"
import { isNamed, namesByLength } from "../shared/names.js"

const arrayCopies = new Set([
  "concat",
  "slice",
  "toSpliced",
  "toSorted",
  "toReversed",
  "with",
])

const accumulatorCopies = namesByLength([...arrayCopies, "assign", "from"])

/** Reducer details when `callback` is the callback of a reduce/reduceRight call; null otherwise. */
function reducerOf(callback) {
  let owner = callback.parent
  while (owner !== null && unwrapArrayExpression(owner) === callback) {
    owner = owner.parent
  }
  if (owner?.type !== "CallExpression") {
    return null
  }
  const method = arrayMethodTarget(owner.callee)
  const firstArgument = owner.arguments[0]
  if (
    method === null ||
    (method.name !== "reduce" && method.name !== "reduceRight") ||
    owner.arguments.length > 2 ||
    firstArgument === undefined ||
    unwrapArrayExpression(firstArgument) !== callback
  ) {
    return null
  }
  const firstParameter = callback.params[0]
  const accumulator =
    firstParameter?.type === "AssignmentPattern"
      ? firstParameter.left
      : firstParameter
  if (accumulator?.type !== "Identifier") {
    return null
  }
  return { accumulator, callback, initialValue: owner.arguments[1] }
}

/** Every reducer whose callback encloses `node`, innermost first, including through nested callbacks. */
function* enclosingReducers(node) {
  for (
    let parent = node.parent;
    parent !== null && parent.type !== "FunctionDeclaration";
    parent = parent.parent
  ) {
    if (
      parent.type === "ArrowFunctionExpression" ||
      parent.type === "FunctionExpression"
    ) {
      const reducer = reducerOf(parent)
      if (reducer !== null) {
        yield reducer
      }
    }
  }
}

function copiesReducerAccumulator(sourceCode, node, method, reducer) {
  const accumulator = reducer.accumulator
  const isAccumulator = (expression) =>
    referencesAccumulator(sourceCode, expression, accumulator)
  if (
    method.name === "assign" &&
    isGlobalCopyOwner(sourceCode, method.object, "Object")
  ) {
    const target = node.arguments[0]
    return (
      target !== undefined &&
      unwrapArrayExpression(target).type === "ObjectExpression" &&
      node.arguments.slice(1).some(isAccumulator)
    )
  }
  if (
    method.name === "from" &&
    isGlobalCopyOwner(sourceCode, method.object, "Array")
  ) {
    const source = node.arguments[0]
    return source !== undefined && isAccumulator(source)
  }
  return (
    arrayCopies.has(method.name) &&
    reducer.initialValue !== undefined &&
    isKnownArrayExpression(sourceCode, reducer.initialValue) &&
    isAccumulator(method.object)
  )
}

function referencesAccumulator(
  sourceCode,
  node,
  accumulator,
  visited = new Set()
) {
  const variable = resolveArrayBinding(sourceCode, node)
  if (variable === null || visited.has(variable)) {
    return false
  }
  if (variable.identifiers.includes(accumulator)) {
    return true
  }
  visited.add(variable)
  for (const definition of variable.defs) {
    if (
      definition.type === "Variable" &&
      definition.node.type === "VariableDeclarator" &&
      definition.node.id.type === "Identifier" &&
      definition.node.init !== null &&
      definition.node.parent.type === "VariableDeclaration" &&
      definition.node.parent.kind === "const"
    ) {
      return (
        referencesAccumulator(
          sourceCode,
          definition.node.init,
          accumulator,
          visited
        ) && !isReassigned(sourceCode, variable)
      )
    }
  }
  return false
}

function isGlobalCopyOwner(sourceCode, node, name) {
  node = unwrapArrayExpression(node)
  if (node.type !== "Identifier" || node.name !== name) {
    return false
  }
  const variable = resolveArrayBinding(sourceCode, node)
  return variable === null || variable.defs.length === 0
}

/** Reject non-spread copies of reducer accumulators; pair with oxc/no-accumulating-spread. */
export const noReduceAccumulatorCopyRule = {
  createOnce(context) {
    return {
      CallExpression(node) {
        const direct = calleeMethodName(node)
        const name =
          direct === undefined ? arrayMethodName(node.callee) : direct
        if (!isNamed(accumulatorCopies, name)) {
          return
        }
        const method = arrayMethodTarget(node.callee)
        for (const reducer of enclosingReducers(node)) {
          if (
            copiesReducerAccumulator(context.sourceCode, node, method, reducer)
          ) {
            context.report({ messageId: "accumulatorCopy", node })
            return
          }
        }
      },
    }
  },
  meta: {
    docs: {
      description:
        "Disallow copying growing reducer accumulators with Object.assign, Array.from, or array copy methods.",
    },
    messages: {
      accumulatorCopy:
        "Do not copy the reducer accumulator on every iteration; growing copies can cause quadratic work. Mutate a fresh, locally owned accumulator and return it, or use an iterator pipeline/flatMap.",
    },
    type: "problem",
  },
}
