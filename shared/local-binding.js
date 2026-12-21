import {
  mentionedIdentifiers,
  mentionsWord,
  writeFollowers,
} from "./source-text.js"
import { walkNodes } from "./walk.js"

const functionTypes = new Set([
  "ArrowFunctionExpression",
  "FunctionDeclaration",
  "FunctionExpression",
  "TSDeclareFunction",
  "TSEmptyBodyFunctionExpression",
])

const opaqueScopeTypes = new Set([
  "TSCallSignatureDeclaration",
  "TSConditionalType",
  "TSConstructorType",
  "TSConstructSignatureDeclaration",
  "TSEnumBody",
  "TSEnumDeclaration",
  "TSFunctionType",
  "TSInterfaceDeclaration",
  "TSMappedType",
  "TSMethodSignature",
  "TSTypeAliasDeclaration",
])

let file = { program: null }

function fileState(sourceCode) {
  const program = sourceCode.ast
  if (file.program !== program) {
    file = {
      bindings: new Map(),
      hoists: mentionsWord(sourceCode.text, "var"),
      program,
      writes: null,
    }
  }
  return file
}

export function collectBound(pattern, name, found) {
  switch (pattern.type) {
    case "ArrayPattern": {
      for (const element of pattern.elements) {
        if (element !== null) {
          collectBound(element, name, found)
        }
      }
      break
    }
    case "AssignmentPattern": {
      collectBound(pattern.left, name, found)
      break
    }
    case "Identifier": {
      if (name === null || pattern.name === name) {
        found.push(pattern)
      }
      break
    }
    case "ObjectPattern": {
      for (const property of pattern.properties) {
        collectBound(
          property.type === "RestElement" ? property.argument : property.value,
          name,
          found
        )
      }
      break
    }
    case "RestElement": {
      collectBound(pattern.argument, name, found)
      break
    }
    case "TSParameterProperty": {
      collectBound(pattern.parameter, name, found)
      break
    }
    default:
  }
}

function pushNamed(declaration, name, type, defs) {
  const id = declaration.id
  if (id !== null && id.type === "Identifier" && id.name === name) {
    defs.push({ name: id, node: declaration, parent: null, type })
  }
}

function isNestedFunctionDeclaration(statement, name) {
  return (
    statement !== null &&
    statement.type === "FunctionDeclaration" &&
    statement.id?.name === name
  )
}

function collectStatement(statement, name, defs) {
  let declaration = statement
  if (
    statement.type === "ExportNamedDeclaration" ||
    statement.type === "ExportDefaultDeclaration"
  ) {
    declaration = statement.declaration
    if (declaration === null) {
      return true
    }
  }
  switch (declaration.type) {
    case "ClassDeclaration": {
      pushNamed(declaration, name, "ClassName", defs)
      break
    }
    case "FunctionDeclaration":
    case "TSDeclareFunction": {
      pushNamed(declaration, name, "FunctionName", defs)
      break
    }
    case "IfStatement": {
      return !(
        isNestedFunctionDeclaration(declaration.consequent, name) ||
        isNestedFunctionDeclaration(declaration.alternate, name)
      )
    }
    case "ImportDeclaration": {
      for (const specifier of declaration.specifiers) {
        if (specifier.local.name === name) {
          defs.push({
            name: specifier.local,
            node: specifier,
            parent: declaration,
            type: "ImportBinding",
          })
        }
      }
      break
    }
    case "LabeledStatement": {
      return !isNestedFunctionDeclaration(declaration.body, name)
    }
    case "TSEnumDeclaration": {
      pushNamed(declaration, name, "TSEnumName", defs)
      break
    }
    case "TSImportEqualsDeclaration": {
      return declaration.id.name !== name
    }
    case "TSInterfaceDeclaration":
    case "TSTypeAliasDeclaration": {
      pushNamed(declaration, name, "Type", defs)
      break
    }
    case "TSModuleDeclaration": {
      if (declaration.kind !== "global") {
        pushNamed(declaration, name, "TSModuleName", defs)
      }
      break
    }
    case "VariableDeclaration": {
      for (const declarator of declaration.declarations) {
        const found = []
        collectBound(declarator.id, name, found)
        for (const identifier of found) {
          defs.push({
            name: identifier,
            node: declarator,
            parent: declaration,
            type: "Variable",
          })
        }
      }
      break
    }
    default:
  }
  return true
}

function collectStatements(statements, name, defs) {
  for (const statement of statements) {
    if (!collectStatement(statement, name, defs)) {
      return false
    }
  }
  return true
}

function bindsTypeParameter(node, name) {
  const parameters = node.typeParameters?.params
  if (parameters === undefined) {
    return false
  }
  for (const parameter of parameters) {
    if (parameter.name.name === name) {
      return true
    }
  }
  return false
}

function collectLoopDeclaration(declaration, name, defs) {
  return (
    declaration === null ||
    declaration.type !== "VariableDeclaration" ||
    collectStatement(declaration, name, defs)
  )
}

function collectScope(node, child, name, defs) {
  const type = node.type
  if (functionTypes.has(type)) {
    if (
      bindsTypeParameter(node, name) ||
      (name === "arguments" && type !== "ArrowFunctionExpression")
    ) {
      return false
    }
    for (const parameter of node.params) {
      const found = []
      collectBound(parameter, name, found)
      for (const identifier of found) {
        defs.push({
          name: identifier,
          node,
          parent: null,
          type: "Parameter",
        })
      }
    }
    const body = node.body
    if (
      child === body &&
      body.type === "BlockStatement" &&
      !collectStatements(body.body, name, defs)
    ) {
      return false
    }
    if (defs.length === 0 && type === "FunctionExpression") {
      pushNamed(node, name, "FunctionName", defs)
    }
    return true
  }
  switch (type) {
    case "BlockStatement": {
      return (
        functionTypes.has(node.parent.type) ||
        collectStatements(node.body, name, defs)
      )
    }
    case "CatchClause": {
      if (node.param !== null) {
        const found = []
        collectBound(node.param, name, found)
        for (const identifier of found) {
          defs.push({
            name: identifier,
            node,
            parent: null,
            type: "CatchClause",
          })
        }
      }
      return true
    }
    case "ClassDeclaration":
    case "ClassExpression": {
      if (child.type === "Decorator") {
        return true
      }
      if (bindsTypeParameter(node, name)) {
        return false
      }
      pushNamed(node, name, "ClassName", defs)
      return true
    }
    case "ForInStatement":
    case "ForOfStatement": {
      return collectLoopDeclaration(node.left, name, defs)
    }
    case "ForStatement": {
      return collectLoopDeclaration(node.init, name, defs)
    }
    case "Program":
    case "StaticBlock":
    case "TSModuleBlock": {
      return collectStatements(node.body, name, defs)
    }
    case "SwitchStatement": {
      if (child === node.discriminant) {
        return true
      }
      for (const switchCase of node.cases) {
        if (!collectStatements(switchCase.consequent, name, defs)) {
          return false
        }
      }
      return true
    }
    default: {
      return !opaqueScopeTypes.has(type)
    }
  }
}

function isTypeName(identifier) {
  let node = identifier
  let parent = node.parent
  while (parent.type === "TSQualifiedName" && parent.left === node) {
    node = parent
    parent = node.parent
  }
  return (
    (parent.type === "TSTypeReference" && parent.typeName === node) ||
    parent.type === "TSClassImplements" ||
    parent.type === "TSInterfaceHeritage"
  )
}

export function localBinding(sourceCode, identifier) {
  let node = identifier.parent
  if (node === undefined || isTypeName(identifier)) {
    return undefined
  }
  const state = fileState(sourceCode)
  if (state.hoists) {
    return undefined
  }
  const name = identifier.name
  const defs = []
  let child = identifier
  while (node !== null) {
    if (!collectScope(node, child, name, defs)) {
      return undefined
    }
    if (defs.length > 0) {
      const key = defs[0].name
      let binding = state.bindings.get(key)
      if (binding === undefined) {
        const identifiers = []
        for (const definition of defs) {
          identifiers.push(definition.name)
        }
        binding = {
          defs,
          identifiers,
          name,
          reassigned: null,
          references: null,
        }
        state.bindings.set(key, binding)
      }
      return binding
    }
    child = node
    node = node.parent
  }
  return null
}

export function valueBinding(sourceCode, identifier) {
  const binding = localBinding(sourceCode, identifier)
  if (binding === undefined || binding === null) {
    return binding
  }
  return binding.defs.every((definition) => definition.type === "Type")
    ? undefined
    : binding
}

function addWrite(target, writes) {
  switch (target.type) {
    case "ArrayPattern": {
      for (const element of target.elements) {
        if (element !== null) {
          addWrite(element, writes)
        }
      }
      break
    }
    case "AssignmentPattern": {
      addWrite(target.left, writes)
      break
    }
    case "Identifier": {
      const targets = writes.get(target.name)
      if (targets === undefined) {
        writes.set(target.name, [target])
      } else {
        targets.push(target)
      }
      break
    }
    case "ObjectPattern": {
      for (const property of target.properties) {
        addWrite(
          property.type === "RestElement" ? property.argument : property.value,
          writes
        )
      }
      break
    }
    case "RestElement": {
      addWrite(target.argument, writes)
      break
    }
    default:
  }
}

function collectWrites(sourceCode) {
  const writes = new Map()
  walkNodes(sourceCode.ast, sourceCode.visitorKeys, (node) => {
    const type = node.type
    if (type === "AssignmentExpression") {
      const left = node.left
      addWrite(
        left.type === "TSAsExpression" ||
          left.type === "TSTypeAssertion" ||
          left.type === "TSNonNullExpression"
          ? left.expression
          : left,
        writes
      )
    } else if (type === "UpdateExpression") {
      addWrite(node.argument, writes)
    } else if (
      (type === "ForInStatement" || type === "ForOfStatement") &&
      node.left.type !== "VariableDeclaration"
    ) {
      addWrite(node.left, writes)
    }
  })
  return writes
}

function scopeReassigned(sourceCode, binding) {
  const [definition] = binding.defs
  for (const variable of sourceCode.getDeclaredVariables(definition.node)) {
    if (variable.identifiers.includes(definition.name)) {
      return variable.references.some(
        (reference) => reference.isWrite() && !reference.init
      )
    }
  }
  return false
}

function isWriteTarget(identifier) {
  let node = identifier
  for (;;) {
    const parent = node.parent
    switch (parent.type) {
      case "ArrayPattern":
      case "ObjectPattern": {
        break
      }
      case "AssignmentExpression": {
        return parent.left === node
      }
      case "AssignmentPattern": {
        if (parent.left !== node) {
          return false
        }
        break
      }
      case "ForInStatement":
      case "ForOfStatement": {
        return parent.left === node
      }
      case "Property": {
        if (
          parent.parent.type !== "ObjectPattern" ||
          (parent.value !== node && !(parent.shorthand && parent.key === node))
        ) {
          return false
        }
        break
      }
      case "RestElement": {
        if (parent.argument !== node) {
          return false
        }
        break
      }
      case "TSAsExpression":
      case "TSNonNullExpression":
      case "TSTypeAssertion": {
        const outer = parent.parent
        return (
          parent.expression === node &&
          outer.type === "AssignmentExpression" &&
          outer.left === parent
        )
      }
      case "UpdateExpression": {
        return parent.argument === node
      }
      default: {
        return false
      }
    }
    node = parent
  }
}

function writeTargets(sourceCode, name) {
  const mentioned = mentionedIdentifiers(sourceCode, name, writeFollowers)
  if (mentioned !== null) {
    return mentioned.filter(isWriteTarget)
  }
  const state = fileState(sourceCode)
  state.writes ??= collectWrites(sourceCode)
  return state.writes.get(name) ?? []
}

function localReassigned(sourceCode, binding) {
  for (const target of writeTargets(sourceCode, binding.name)) {
    const resolved = localBinding(sourceCode, target)
    if (
      resolved === undefined ||
      (resolved !== null &&
        resolved.defs.some((definition) => definition.type === "Type"))
    ) {
      return scopeReassigned(sourceCode, binding)
    }
    if (resolved === binding) {
      return true
    }
  }
  return false
}

export function isReassigned(sourceCode, variable) {
  if (variable.references !== null) {
    return variable.references.some(
      (reference) => reference.isWrite() && !reference.init
    )
  }
  variable.reassigned ??= localReassigned(sourceCode, variable)
  return variable.reassigned
}
