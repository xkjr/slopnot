import { bindingInitializer } from "../shared/binding-init.js"
import {
  classifyUnsafeDictionaryValue,
  classifyWideningTarget,
  isKnownEvidenceExpression,
} from "../shared/dict-types.js"
import {
  containsUnknownType,
  functionParameterBindingName,
  functionParameterTypeAnnotation,
} from "../shared/func-params.js"
import { collectBound, isReassigned } from "../shared/local-binding.js"
import { resolveVariable } from "../shared/resolve.js"
import {
  assignmentFollowers,
  callFollowers,
  mentionedIdentifiers,
} from "../shared/source-text.js"
import { typeEnvironment } from "../shared/type-alias.js"
import { walkNodes } from "../shared/walk.js"

function unwrapExpression(expression) {
  let current = expression
  while (
    current.type === "ParenthesizedExpression" ||
    current.type === "TSAsExpression" ||
    current.type === "TSSatisfiesExpression" ||
    current.type === "TSTypeAssertion" ||
    current.type === "TSNonNullExpression"
  ) {
    current = current.expression
  }
  return current
}

function variableDeclarator(variable) {
  if (variable.defs.length !== 1) {
    return null
  }
  const [definition] = variable.defs
  return definition?.type === "Variable" &&
    definition.node.type === "VariableDeclarator"
    ? definition.node
    : null
}

function isConstDeclarator(declarator) {
  return (
    declarator.parent.type === "VariableDeclaration" &&
    declarator.parent.kind === "const"
  )
}

function hasKnownEvidence(
  sourceCode,
  expression,
  visitedVariables = new Set()
) {
  if (isKnownEvidenceExpression(expression)) {
    return true
  }
  const unwrapped = unwrapExpression(expression)
  if (unwrapped.type !== "Identifier") {
    return false
  }
  const variable = resolveVariable(sourceCode, unwrapped)
  if (variable === null || visitedVariables.has(variable)) {
    return false
  }
  const declarator = variableDeclarator(variable)
  if (declarator === null || !isConstDeclarator(declarator)) {
    return false
  }
  const initializer = bindingInitializer(declarator, variable.name)
  if (initializer === null) {
    return false
  }
  visitedVariables.add(variable)
  return (
    hasKnownEvidence(sourceCode, initializer, visitedVariables) &&
    !isReassigned(sourceCode, variable)
  )
}

function isFunctionExpression(node) {
  return (
    node.type === "ArrowFunctionExpression" ||
    node.type === "FunctionDeclaration" ||
    node.type === "FunctionExpression" ||
    node.type === "TSDeclareFunction" ||
    node.type === "TSEmptyBodyFunctionExpression"
  )
}

function localFunctionForCall(sourceCode, callee) {
  const unwrapped = unwrapExpression(callee)
  if (isFunctionExpression(unwrapped)) {
    return unwrapped
  }
  if (unwrapped.type !== "Identifier") {
    return null
  }
  const variable = resolveVariable(sourceCode, unwrapped)
  if (variable === null || variable.defs.length !== 1) {
    return null
  }
  const [definition] = variable.defs
  if (definition === undefined) {
    return null
  }
  if (
    definition.type === "FunctionName" &&
    isFunctionExpression(definition.node)
  ) {
    return definition.node
  }
  if (
    definition.type !== "Variable" ||
    definition.node.type !== "VariableDeclarator"
  ) {
    return null
  }
  const initializer = bindingInitializer(definition.node, variable.name)
  if (initializer === null) {
    return null
  }
  const unwrappedInitializer = unwrapExpression(initializer)
  return isFunctionExpression(unwrappedInitializer)
    ? unwrappedInitializer
    : null
}

function variableTypeAnnotation(sourceCode, variable) {
  if (variable.defs.length !== 1) {
    return null
  }
  const [definition] = variable.defs
  if (definition === undefined) {
    return null
  }
  if (
    definition.type === "Variable" &&
    definition.node.type === "VariableDeclarator" &&
    definition.node.id.type === "Identifier"
  ) {
    return definition.node.id.typeAnnotation ?? null
  }
  if (
    definition.type !== "Parameter" ||
    !isFunctionExpression(definition.node)
  ) {
    return null
  }
  const parameter = definition.node.params.find(
    (candidate) =>
      functionParameterBindingName(candidate, sourceCode) === variable.name
  )
  return parameter === undefined
    ? null
    : (functionParameterTypeAnnotation(parameter) ?? null)
}

function hasInformativeType(type, environment) {
  return classifyUnsafeDictionaryValue(type, environment) === null
}

function hasKnownCallArgumentEvidence(
  sourceCode,
  expression,
  environment,
  visitedVariables = new Set()
) {
  if (
    expression.type === "ParenthesizedExpression" ||
    expression.type === "TSNonNullExpression"
  ) {
    return hasKnownCallArgumentEvidence(
      sourceCode,
      expression.expression,
      environment,
      visitedVariables
    )
  }
  if (
    expression.type === "TSAsExpression" ||
    expression.type === "TSTypeAssertion"
  ) {
    return hasInformativeType(expression.typeAnnotation, environment)
  }
  if (expression.type === "TSSatisfiesExpression") {
    return hasKnownCallArgumentEvidence(
      sourceCode,
      expression.expression,
      environment,
      visitedVariables
    )
  }
  if (expression.type === "CallExpression") {
    const owner = localFunctionForCall(sourceCode, expression.callee)
    const returnType = owner?.returnType?.typeAnnotation
    return (
      returnType !== undefined && hasInformativeType(returnType, environment)
    )
  }
  if (expression.type !== "Identifier") {
    return isKnownEvidenceExpression(expression)
  }
  const variable = resolveVariable(sourceCode, expression)
  if (variable === null || visitedVariables.has(variable)) {
    return false
  }
  const annotation = variableTypeAnnotation(sourceCode, variable)
  if (annotation !== null) {
    return hasInformativeType(annotation.typeAnnotation, environment)
  }
  const declarator = variableDeclarator(variable)
  if (declarator === null || !isConstDeclarator(declarator)) {
    return false
  }
  const initializer = bindingInitializer(declarator, variable.name)
  if (initializer === null) {
    return false
  }
  visitedVariables.add(variable)
  return (
    hasKnownCallArgumentEvidence(
      sourceCode,
      initializer,
      environment,
      visitedVariables
    ) && !isReassigned(sourceCode, variable)
  )
}

function typePredicateSubjectIndex(sourceCode, owner) {
  const predicate = owner.returnType?.typeAnnotation
  if (
    predicate?.type !== "TSTypePredicate" ||
    predicate.parameterName.type !== "Identifier"
  ) {
    return null
  }
  const predicateParameterName = predicate.parameterName.name
  const index = owner.params.findIndex(
    (parameter) =>
      functionParameterBindingName(parameter, sourceCode) ===
      predicateParameterName
  )
  return index === -1 ? null : index
}

function annotationTarget(annotation, environment) {
  return annotation === null || annotation === undefined
    ? null
    : classifyWideningTarget(annotation.typeAnnotation, environment)
}

function returnStatements(body) {
  const found = []
  const pending = [body]
  while (pending.length > 0) {
    const node = pending.pop()
    switch (node.type) {
      case "BlockStatement": {
        for (let index = node.body.length - 1; index >= 0; index -= 1) {
          pending.push(node.body[index])
        }
        break
      }
      case "DoWhileStatement":
      case "ForInStatement":
      case "ForOfStatement":
      case "ForStatement":
      case "LabeledStatement":
      case "WhileStatement":
      case "WithStatement": {
        pending.push(node.body)
        break
      }
      case "IfStatement": {
        if (node.alternate !== null) {
          pending.push(node.alternate)
        }
        pending.push(node.consequent)
        break
      }
      case "ReturnStatement": {
        if (node.argument) {
          found.push(node)
        }
        break
      }
      case "SwitchStatement": {
        for (let index = node.cases.length - 1; index >= 0; index -= 1) {
          const statements = node.cases[index].consequent
          for (let item = statements.length - 1; item >= 0; item -= 1) {
            pending.push(statements[item])
          }
        }
        break
      }
      case "TryStatement": {
        if (node.finalizer !== null) {
          pending.push(node.finalizer)
        }
        if (node.handler !== null) {
          pending.push(node.handler.body)
        }
        pending.push(node.block)
        break
      }
      default:
    }
  }
  return found
}

function sourceKeyName(sourceCode, key) {
  if (key.type === "Identifier" || key.type === "PrivateIdentifier") {
    return key.name
  }
  if (key.type === "Literal") {
    return String(key.value)
  }
  return sourceCode.getText(key)
}

function functionName(sourceCode, owner) {
  if (owner === null) {
    return "anonymous function"
  }
  if (owner.id !== null) {
    return owner.id.name
  }
  let holder = owner
  while (
    holder.parent.expression === holder &&
    unwrapExpression(holder.parent) !== holder.parent
  ) {
    holder = holder.parent
  }
  const parent = holder.parent
  if (parent.type === "VariableDeclarator" && parent.id.type === "Identifier") {
    return parent.id.name
  }
  if (
    (parent.type === "MethodDefinition" ||
      parent.type === "Property" ||
      parent.type === "PropertyDefinition") &&
    parent.value === holder
  ) {
    return sourceKeyName(sourceCode, parent.key)
  }
  return "anonymous function"
}

function isEmptyObjectExpression(expression) {
  const unwrapped = unwrapExpression(expression)
  return (
    unwrapped.type === "ObjectExpression" && unwrapped.properties.length === 0
  )
}

function isDictionaryAccumulatorTarget(destination) {
  return (
    destination.kind === "open dictionary" ||
    destination.kind === "generic container"
  )
}

function hasParentAssertion(node) {
  return (
    node.parent?.type === "TSAsExpression" ||
    node.parent?.type === "TSTypeAssertion"
  )
}

/** Detect sound syntactic cases where a known value is explicitly widened and loses evidence. */
export const noKnownValueWideningRule = {
  createOnce(context) {
    const wideBindings = new Set()
    const predicateNames = new Set()
    const immediateCalls = []
    const environment = () => typeEnvironment(context.sourceCode)
    const reportFlow = (expression, destination, subject) => {
      if (destination === null) {
        return
      }
      if (
        isDictionaryAccumulatorTarget(destination) &&
        isEmptyObjectExpression(expression)
      ) {
        return
      }
      if (!hasKnownEvidence(context.sourceCode, expression)) {
        return
      }
      context.report({
        data: { subject, target: destination.kind },
        messageId: "widening",
        node: expression,
      })
    }

    const checkAssignment = (node) => {
      const variable = resolveVariable(context.sourceCode, node.left)
      if (variable === null) {
        return
      }
      const declarator = variableDeclarator(variable)
      if (declarator === null || declarator.id.type !== "Identifier") {
        return
      }
      reportFlow(
        node.right,
        annotationTarget(declarator.id.typeAnnotation, environment()),
        `binding \`${declarator.id.name}\``
      )
    }

    const checkPredicateCall = (node) => {
      const owner = localFunctionForCall(context.sourceCode, node.callee)
      if (owner === null) {
        return
      }
      const parameterIndex = typePredicateSubjectIndex(
        context.sourceCode,
        owner
      )
      if (parameterIndex === null) {
        return
      }
      const parameter = owner.params[parameterIndex]
      const argument = node.arguments[parameterIndex]
      if (
        parameter === undefined ||
        argument === undefined ||
        argument.type === "SpreadElement"
      ) {
        return
      }
      const parameterAnnotation = functionParameterTypeAnnotation(parameter)
      if (
        parameterAnnotation === null ||
        parameterAnnotation === undefined ||
        !containsUnknownType(parameterAnnotation.typeAnnotation)
      ) {
        return
      }
      if (
        !hasKnownCallArgumentEvidence(
          context.sourceCode,
          argument,
          environment()
        )
      ) {
        return
      }
      context.report({
        data: {
          subject: `argument for parameter \`${functionParameterBindingName(parameter, context.sourceCode)}\` of \`${functionName(context.sourceCode, owner)}\``,
          target: "unknown",
        },
        messageId: "widening",
        node: argument,
      })
    }

    const notePredicate = (owner) => {
      const subject = typePredicateSubjectIndex(context.sourceCode, owner)
      const annotation =
        subject === null
          ? null
          : functionParameterTypeAnnotation(owner.params[subject])
      if (!annotation || !containsUnknownType(annotation.typeAnnotation)) {
        return
      }
      let call = owner
      while (
        call.parent.expression === call &&
        unwrapExpression(call.parent) !== call.parent
      ) {
        call = call.parent
      }
      if (
        call.parent.type === "CallExpression" &&
        call.parent.callee === call
      ) {
        immediateCalls.push(call.parent)
      }
      if (owner.id) {
        predicateNames.add(owner.id.name)
      }
      let initializer = owner
      while (initializer.parent.expression === initializer) {
        initializer = initializer.parent
      }
      const declaration = initializer.parent
      if (
        declaration.type !== "VariableDeclarator" ||
        declaration.init !== initializer
      ) {
        return
      }
      const bound = []
      collectBound(declaration.id, null, bound)
      for (const identifier of bound) {
        predicateNames.add(identifier.name)
      }
    }

    const checkReturns = (owner, annotation) => {
      const type = annotation.typeAnnotation
      if (type.type === "TSTypePredicate") {
        notePredicate(owner)
        return
      }
      const target = classifyWideningTarget(type, environment())
      if (target === null) {
        return
      }
      const subject = `return value of \`${functionName(context.sourceCode, owner)}\``
      const body = owner.body
      if (body.type !== "BlockStatement") {
        reportFlow(body, target, subject)
        return
      }
      for (const statement of returnStatements(body)) {
        reportFlow(statement.argument, target, subject)
      }
    }

    const checkAssertion = (node) => {
      if (!hasParentAssertion(node)) {
        reportFlow(
          node.expression,
          classifyWideningTarget(node.typeAnnotation, environment()),
          "assertion"
        )
      }
    }

    const checkAssignmentTo = (identifier) => {
      const parent = identifier.parent
      if (
        parent.type === "AssignmentExpression" &&
        parent.left === identifier &&
        parent.operator === "="
      ) {
        checkAssignment(parent)
      }
    }

    const checkCallOf = (identifier) => {
      let callee = identifier
      while (
        callee.parent.expression === callee &&
        unwrapExpression(callee.parent) !== callee.parent
      ) {
        callee = callee.parent
      }
      const call = callee.parent
      if (call.type === "CallExpression" && call.callee === callee) {
        checkPredicateCall(call)
      }
    }

    const checkDeferred = (node) => {
      if (node.type !== "Identifier") {
        return
      }
      if (wideBindings.has(node.name)) {
        checkAssignmentTo(node)
      }
      if (predicateNames.has(node.name)) {
        checkCallOf(node)
      }
    }

    const collectMentioned = (names, allowed, mentioned) => {
      for (const name of names) {
        const identifiers = mentionedIdentifiers(
          context.sourceCode,
          name,
          allowed
        )
        if (identifiers === null) {
          return false
        }
        for (const identifier of identifiers) {
          mentioned.add(identifier)
        }
      }
      return true
    }

    return {
      after() {
        for (const call of immediateCalls) {
          checkPredicateCall(call)
        }
        if (wideBindings.size === 0 && predicateNames.size === 0) {
          return
        }
        const mentioned = new Set()
        if (
          !collectMentioned(wideBindings, assignmentFollowers, mentioned) ||
          !collectMentioned(predicateNames, callFollowers, mentioned)
        ) {
          walkNodes(
            context.sourceCode.ast,
            context.sourceCode.visitorKeys,
            checkDeferred
          )
          return
        }
        for (const identifier of mentioned) {
          checkDeferred(identifier)
        }
      },
      before() {
        wideBindings.clear()
        predicateNames.clear()
        immediateCalls.length = 0
      },
      TSAsExpression: checkAssertion,
      TSTypeAnnotation(node) {
        const parent = node.parent
        switch (parent.type) {
          case "AccessorProperty":
          case "PropertyDefinition": {
            if (parent.typeAnnotation !== node || !parent.value) {
              break
            }
            const target = classifyWideningTarget(
              node.typeAnnotation,
              environment()
            )
            if (target !== null) {
              reportFlow(
                parent.value,
                target,
                `property \`${sourceKeyName(context.sourceCode, parent.key)}\``
              )
            }
            break
          }
          case "ArrowFunctionExpression":
          case "FunctionDeclaration":
          case "FunctionExpression": {
            if (parent.returnType === node) {
              checkReturns(parent, node)
            }
            break
          }
          case "Identifier": {
            const declarator = parent.parent
            if (
              declarator.type !== "VariableDeclarator" ||
              declarator.id !== parent
            ) {
              break
            }
            const target = classifyWideningTarget(
              node.typeAnnotation,
              environment()
            )
            if (target === null) {
              break
            }
            wideBindings.add(parent.name)
            if (declarator.init) {
              reportFlow(declarator.init, target, `binding \`${parent.name}\``)
            }
            break
          }
          case "TSDeclareFunction":
          case "TSEmptyBodyFunctionExpression": {
            if (
              parent.returnType === node &&
              node.typeAnnotation.type === "TSTypePredicate"
            ) {
              notePredicate(parent)
            }
            break
          }
          default:
        }
      },
      TSTypeAssertion: checkAssertion,
    }
  },
  meta: {
    docs: {
      description:
        "Disallow syntactically established values from flowing into explicitly broad or anonymous target types that discard useful evidence.",
    },
    messages: {
      widening:
        "The explicit {{target}} type on {{subject}} discards known type evidence. Keep inference, validate with `satisfies`, or use a named owner contract.",
    },
    type: "problem",
  },
}
