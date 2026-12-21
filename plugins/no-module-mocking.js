import { calleeMethodName } from "../shared/callee.js"
import { isNamed, namesByLength } from "../shared/names.js"
import { resolveVariable } from "../shared/resolve.js"

// Test-runner objects, the modules that export them, and their module-mocking methods.
const runners = new Map([
  [
    "vi",
    {
      methods: new Set(["doMock", "doUnmock", "importMock", "mock", "unmock"]),
      sources: new Set(["vitest"]),
    },
  ],
  [
    "jest",
    {
      methods: new Set([
        "createMockFromModule",
        "doMock",
        "dontMock",
        "enableAutomock",
        "mock",
        "requireMock",
        "setMock",
        "unmock",
        "unstable_mockModule",
      ]),
      sources: new Set(["@jest/globals"]),
    },
  ],
  [
    "mock",
    {
      methods: new Set(["module"]),
      sources: new Set(["bun:test", "node:test"]),
    },
  ],
])

const mockingMethods = namesByLength(
  [...runners.values()].flatMap(({ methods }) => [...methods])
)

function staticPropertyName(member) {
  if (!member.computed) {
    return member.property.type === "Identifier" ? member.property.name : null
  }
  // Non-string literals never match a method name, so they need no filtering.
  return member.property.type === "Literal" ? member.property.value : null
}

/**
 * Name the test-runner object an identifier refers to: an imported runner export
 * (under any local name) or, for vi/jest, the undeclared global.
 */
function runnerName(sourceCode, identifier) {
  const variable = resolveVariable(sourceCode, identifier)
  const definition = variable?.defs[0]
  if (definition === undefined) {
    return identifier.name === "mock" ? null : identifier.name
  }
  const specifier = definition.node
  if (
    definition.type !== "ImportBinding" ||
    specifier.type !== "ImportSpecifier" ||
    specifier.imported.type !== "Identifier"
  ) {
    return null
  }
  const name = specifier.imported.name
  return runners.get(name)?.sources.has(definition.parent.source.value)
    ? name
    : null
}

/** Ban replacing whole modules in tests; inject the dependency instead. */
export const noModuleMockingRule = {
  createOnce(context) {
    return {
      CallExpression(node) {
        const method = calleeMethodName(node)
        if (!isNamed(mockingMethods, method)) {
          return
        }
        const object = node.callee.object
        let runner = null
        if (object.type === "Identifier") {
          runner = runnerName(context.sourceCode, object)
        } else if (object.type === "MemberExpression") {
          // node:test's TestContext exposes the same tracker as `t.mock`.
          runner = staticPropertyName(object) === "mock" ? "mock" : null
        }
        if (runner !== null && runners.get(runner)?.methods.has(method)) {
          context.report({
            data: { call: `${runner}.${method}` },
            messageId: "moduleMock",
            node,
          })
        }
      },
    }
  },
  meta: {
    docs: {
      description:
        "Disallow module mocking (vi.mock, jest.mock, mock.module); pass dependencies explicitly so tests exercise real wiring.",
    },
    messages: {
      moduleMock:
        "`{{call}}` replaces a module behind the code's back. Pass the dependency in as a parameter and supply a test implementation there.",
    },
    type: "problem",
  },
}
