import { bindsTypeParameter } from "./type-params.js"

const scopeTypes = new Set([
  "BlockStatement",
  "Program",
  "StaticBlock",
  "SwitchStatement",
  "TSModuleBlock",
])

const noSubstitutions = new Map()
const noAliases = new Set()
const noBindings = new Map()

let environment = { program: null }

export function typeEnvironment(sourceCode) {
  const program = sourceCode.ast
  if (environment.program !== program) {
    environment = {
      program,
      scopes: new Map(),
      visitorKeys: sourceCode.visitorKeys,
    }
  }
  return environment
}

/** Keep merged interfaces together; any other duplicate declaration is ambiguous. */
function mergedBinding(existing, node) {
  if (node.type !== "TSInterfaceDeclaration") {
    return null
  }
  if (existing?.type === "TSInterfaceDeclaration") {
    return { declarations: [existing, node], type: "MergedInterfaces" }
  }
  if (existing?.type === "MergedInterfaces") {
    existing.declarations.push(node)
    return existing
  }
  return null
}

function recordBinding(name, node, bindings) {
  const recorded = bindings === noBindings ? new Map() : bindings
  const existing = recorded.get(name)
  recorded.set(
    name,
    existing === undefined ? node : mergedBinding(existing, node)
  )
  return recorded
}

function recordStatements(statements, bindings) {
  let recorded = bindings
  for (const statement of statements) {
    let declaration = statement
    if (
      statement.type === "ExportNamedDeclaration" ||
      statement.type === "ExportDefaultDeclaration"
    ) {
      declaration = statement.declaration
      if (declaration === null) {
        continue
      }
    }
    switch (declaration.type) {
      case "ClassDeclaration":
      case "TSEnumDeclaration":
      case "TSInterfaceDeclaration":
      case "TSTypeAliasDeclaration": {
        const name = declaration.id?.name
        if (name !== undefined) {
          recorded = recordBinding(name, declaration, recorded)
        }
        break
      }
      case "ImportDeclaration": {
        for (const specifier of declaration.specifiers) {
          recorded = recordBinding(specifier.local.name, specifier, recorded)
        }
        break
      }
      default:
    }
  }
  return recorded
}

function scopeBindings(scope, scopes) {
  let bindings = scopes.get(scope)
  if (bindings === undefined) {
    bindings = noBindings
    if (scope.type === "SwitchStatement") {
      for (const switchCase of scope.cases) {
        bindings = recordStatements(switchCase.consequent, bindings)
      }
    } else {
      bindings = recordStatements(scope.body, bindings)
    }
    scopes.set(scope, bindings)
  }
  return bindings
}

function isClassExpressionNamed(node, name) {
  return node.type === "ClassExpression" && node.id?.name === name
}

function nearestBinding(name, use, { scopes }) {
  for (let node = use; node; node = node.parent) {
    if (scopeTypes.has(node.type)) {
      const bindings = scopeBindings(node, scopes)
      if (bindings !== noBindings) {
        const binding = bindings.get(name)
        if (binding !== undefined) {
          return { binding, scope: node }
        }
      }
    } else if (isClassExpressionNamed(node, name)) {
      return { binding: node, scope: node }
    }
  }
  return null
}

function isTypeParameterBelow(name, use, scope, visitorKeys) {
  let child = null
  for (let node = use; node && node !== scope; node = node.parent) {
    if (bindsTypeParameter(node, child, name, visitorKeys)) {
      return true
    }
    child = node
  }
  return false
}

// undefined means unbound; null means a type parameter or ambiguous declarations;
// merged interfaces resolve to `{ type: "MergedInterfaces", declarations }`.
export function visibleTypeBinding(name, use, environment) {
  const found = nearestBinding(name, use, environment)
  if (found === null) {
    return isTypeParameterBelow(name, use, null, environment.visitorKeys)
      ? null
      : undefined
  }
  return isTypeParameterBelow(name, use, found.scope, environment.visitorKeys)
    ? null
    : found.binding
}

export function visibleTypeDeclaration(name, use, environment) {
  const found = nearestBinding(name, use, environment)
  return found === null ||
    found.binding === null ||
    isTypeParameterBelow(name, use, found.scope, environment.visitorKeys)
    ? null
    : found.binding
}

export function visibleTypeAlias(name, use, environment) {
  const declaration = visibleTypeDeclaration(name, use, environment)
  return declaration?.type === "TSTypeAliasDeclaration" ? declaration : null
}

function typeReferenceName(type) {
  return type.typeName.type === "Identifier" ? type.typeName.name : null
}

export function typeArgumentSubstitutions(declaration, reference, caller) {
  const parameters = declaration.typeParameters?.params ?? []
  const arguments_ = reference.typeArguments?.params ?? []
  const next = new Map()
  for (const [index, parameter] of parameters.entries()) {
    const explicitArgument = arguments_[index]
    const argument = explicitArgument ?? parameter.default
    if (argument === null || argument === undefined) {
      return null
    }
    // Explicit arguments belong to the caller. Defaults can refer to earlier parameters.
    next.set(parameter.name.name, {
      substitutions: explicitArgument === undefined ? new Map(next) : caller,
      type: argument,
    })
  }
  return next
}

/** Match a type after resolving visible aliases and substituting their type parameters. */
export function resolvedTypeMatches(type, environment, matcher) {
  const evaluate = (current, substitutions, resolvingAliases) => {
    if (current.type === "TSTypeReference") {
      const name = typeReferenceName(current)
      if (name !== null) {
        const substitution =
          substitutions.size === 0 ? undefined : substitutions.get(name)
        if (
          substitution !== undefined &&
          !current.typeArguments?.params.length
        ) {
          return evaluate(
            substitution.type,
            substitution.substitutions,
            resolvingAliases
          )
        }
        const alias = visibleTypeAlias(name, current, environment)
        if (alias !== null && !resolvingAliases.has(alias)) {
          const nextSubstitutions = typeArgumentSubstitutions(
            alias,
            current,
            substitutions
          )
          if (nextSubstitutions !== null) {
            const nextResolving = new Set(resolvingAliases)
            nextResolving.add(alias)
            return evaluate(
              alias.typeAnnotation,
              nextSubstitutions,
              nextResolving
            )
          }
        }
      }
    }
    return matcher(current, (child) =>
      evaluate(child, substitutions, resolvingAliases)
    )
  }

  return evaluate(type, noSubstitutions, noAliases)
}
