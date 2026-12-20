import { describe, expect, it } from "vitest"

import {
  arrayMethodTarget,
  unwrapArrayExpression,
} from "../shared/array-method.js"
import {
  isKnownEvidenceExpression,
  isPopulatedObjectExpression,
} from "../shared/dict-types.js"
import {
  containsUnknownType,
  functionParameterBindingName,
  functionParameterTypeAnnotation,
} from "../shared/func-params.js"
import { isGlobalReflectMethodCall } from "../shared/reflect-method.js"
import { resolveVariable } from "../shared/resolve.js"
import { typeArgumentSubstitutions } from "../shared/type-alias.js"
import { bindsTypeParameter } from "../shared/type-params.js"
import { unwrapExpressionParentheses } from "../shared/unwrap-expression.js"

// Hand-built ESTree fragments: only the fields the helpers read.
const identifier = (name) => ({ name, type: "Identifier" })
const wrap = (type, expression) => ({ expression, type })
const keyword = (type) => ({ type })
const unknownType = keyword("TSUnknownKeyword")
const stringType = keyword("TSStringKeyword")
const union = (...types) => ({ type: "TSUnionType", types })
const parenthesizedType = (typeAnnotation) => ({
  type: "TSParenthesizedType",
  typeAnnotation,
})
const annotation = (typeAnnotation) => ({
  type: "TSTypeAnnotation",
  typeAnnotation,
})
const typeParameter = (name, defaultType = null) => ({
  default: defaultType,
  name: identifier(name),
  type: "TSTypeParameter",
})
const typeReference = (name, params) => ({
  type: "TSTypeReference",
  typeArguments: params === undefined ? undefined : { params },
  typeName: identifier(name),
})
const member = (object, property, computed = false) => ({
  computed,
  object,
  property,
  type: "MemberExpression",
})
const literal = (value) => ({ type: "Literal", value })

describe("unwrapExpressionParentheses", () => {
  it("returns non-parenthesized expressions unchanged", () => {
    const node = identifier("a")
    expect(unwrapExpressionParentheses(node)).toBe(node)
  })

  it("removes every nested parenthesis layer", () => {
    const inner = identifier("a")
    expect(
      unwrapExpressionParentheses(
        wrap("ParenthesizedExpression", wrap("ParenthesizedExpression", inner))
      )
    ).toBe(inner)
  })

  it("stops at TypeScript wrappers", () => {
    const asExpression = wrap("TSAsExpression", identifier("a"))
    expect(
      unwrapExpressionParentheses(wrap("ParenthesizedExpression", asExpression))
    ).toBe(asExpression)
  })
})

describe("unwrapArrayExpression", () => {
  it.each([
    "ParenthesizedExpression",
    "ChainExpression",
    "TSAsExpression",
    "TSTypeAssertion",
    "TSNonNullExpression",
    "TSSatisfiesExpression",
  ])("unwraps %s", (type) => {
    const inner = identifier("xs")
    expect(unwrapArrayExpression(wrap(type, inner))).toBe(inner)
  })

  it("unwraps mixed nested wrappers", () => {
    const inner = identifier("xs")
    expect(
      unwrapArrayExpression(
        wrap(
          "ParenthesizedExpression",
          wrap(
            "TSAsExpression",
            wrap("TSNonNullExpression", wrap("ChainExpression", inner))
          )
        )
      )
    ).toBe(inner)
  })

  it("does not unwrap TSInstantiationExpression", () => {
    const node = wrap("TSInstantiationExpression", identifier("xs"))
    expect(unwrapArrayExpression(node)).toBe(node)
  })
})

describe("arrayMethodTarget", () => {
  it("reads a non-computed identifier property", () => {
    const object = identifier("xs")
    expect(arrayMethodTarget(member(object, identifier("map")))).toEqual({
      name: "map",
      object,
    })
  })

  it("reads a computed string literal property", () => {
    const object = identifier("xs")
    expect(arrayMethodTarget(member(object, literal("filter"), true))).toEqual({
      name: "filter",
      object,
    })
  })

  it("unwraps the member expression before reading it", () => {
    const object = identifier("xs")
    expect(
      arrayMethodTarget(
        wrap("ChainExpression", member(object, identifier("map")))
      )
    ).toEqual({ name: "map", object })
  })

  it.each([
    ["computed identifier", member(identifier("xs"), identifier("key"), true)],
    ["computed number", member(identifier("xs"), literal(0), true)],
    [
      "computed template",
      member(identifier("xs"), { type: "TemplateLiteral" }, true),
    ],
    [
      "private name",
      member(identifier("xs"), { name: "map", type: "PrivateIdentifier" }),
    ],
    ["plain identifier", identifier("map")],
    ["call expression", { type: "CallExpression" }],
  ])("returns null for a %s", (_label, node) => {
    expect(arrayMethodTarget(node)).toBeNull()
  })
})

describe("containsUnknownType", () => {
  it.each([
    ["unknown", unknownType, true],
    ["parenthesized unknown", parenthesizedType(unknownType), true],
    ["union with unknown", union(stringType, unknownType), true],
    [
      "union with parenthesized nested union",
      union(stringType, parenthesizedType(union(stringType, unknownType))),
      true,
    ],
    ["string", stringType, false],
    ["any", keyword("TSAnyKeyword"), false],
    [
      "union without unknown",
      union(stringType, keyword("TSNumberKeyword")),
      false,
    ],
    [
      "intersection with unknown",
      { type: "TSIntersectionType", types: [unknownType] },
      false,
    ],
    [
      "array of unknown",
      { elementType: unknownType, type: "TSArrayType" },
      false,
    ],
  ])("%s -> %s", (_label, type, expected) => {
    expect(containsUnknownType(type)).toBe(expected)
  })
})

describe("functionParameterTypeAnnotation", () => {
  const typed = annotation(stringType)

  it("reads an identifier annotation", () => {
    expect(
      functionParameterTypeAnnotation({
        ...identifier("a"),
        typeAnnotation: typed,
      })
    ).toBe(typed)
  })

  it("returns null/undefined for an unannotated identifier", () => {
    expect(
      functionParameterTypeAnnotation({
        ...identifier("a"),
        typeAnnotation: null,
      })
    ).toBeNull()
    expect(functionParameterTypeAnnotation(identifier("a"))).toBeUndefined()
  })

  it("prefers the rest element's own annotation", () => {
    expect(
      functionParameterTypeAnnotation({
        argument: {
          ...identifier("rest"),
          typeAnnotation: annotation(unknownType),
        },
        type: "RestElement",
        typeAnnotation: typed,
      })
    ).toBe(typed)
  })

  it("falls back to the rest argument's annotation", () => {
    expect(
      functionParameterTypeAnnotation({
        argument: { ...identifier("rest"), typeAnnotation: typed },
        type: "RestElement",
        typeAnnotation: null,
      })
    ).toBe(typed)
  })

  it("falls back to the default-value pattern's left side", () => {
    expect(
      functionParameterTypeAnnotation({
        left: { ...identifier("a"), typeAnnotation: typed },
        right: literal(1),
        type: "AssignmentPattern",
        typeAnnotation: null,
      })
    ).toBe(typed)
  })

  it("unwraps parameter properties, including defaults", () => {
    expect(
      functionParameterTypeAnnotation({
        parameter: {
          left: { ...identifier("a"), typeAnnotation: typed },
          type: "AssignmentPattern",
          typeAnnotation: null,
        },
        type: "TSParameterProperty",
      })
    ).toBe(typed)
  })
})

describe("functionParameterBindingName", () => {
  const source = "{ a, b }: Options"
  const sourceCode = {
    getText: (node) => source.slice(node.start, node.end),
  }
  const objectPattern = {
    end: source.length,
    start: 0,
    type: "ObjectPattern",
    typeAnnotation: { start: source.indexOf(":"), type: "TSTypeAnnotation" },
  }

  it("returns identifier names", () => {
    expect(functionParameterBindingName(identifier("a"), sourceCode)).toBe("a")
  })

  it("unwraps rest, default and parameter property wrappers", () => {
    const parameter = {
      parameter: {
        left: { argument: identifier("items"), type: "RestElement" },
        type: "AssignmentPattern",
      },
      type: "TSParameterProperty",
    }
    expect(functionParameterBindingName(parameter, sourceCode)).toBe("items")
  })

  it("returns pattern source text without its type annotation", () => {
    expect(functionParameterBindingName(objectPattern, sourceCode)).toBe(
      "{ a, b }"
    )
  })

  it("returns the full pattern text when unannotated", () => {
    expect(
      functionParameterBindingName(
        { ...objectPattern, end: 8, typeAnnotation: undefined },
        sourceCode
      )
    ).toBe("{ a, b }")
  })

  it("returns the full pattern text when its annotation is null", () => {
    // Current behavior: `null?.start` is undefined, so null is treated like no annotation.
    expect(
      functionParameterBindingName(
        { ...objectPattern, end: 8, typeAnnotation: null },
        sourceCode
      )
    ).toBe("{ a, b }")
  })
})

describe("isKnownEvidenceExpression", () => {
  it.each([
    "ObjectExpression",
    "ArrayExpression",
    "ArrowFunctionExpression",
    "ClassExpression",
    "FunctionExpression",
    "NewExpression",
    "Literal",
    "TemplateLiteral",
    "UnaryExpression",
  ])("treats %s as known evidence", (type) => {
    expect(isKnownEvidenceExpression({ type })).toBe(true)
  })

  it.each([
    "Identifier",
    "CallExpression",
    "MemberExpression",
    "AwaitExpression",
    "ConditionalExpression",
    "BinaryExpression",
    "TaggedTemplateExpression",
    "ChainExpression",
  ])("does not treat %s as known evidence", (type) => {
    expect(isKnownEvidenceExpression({ type })).toBe(false)
  })

  it.each([
    "ParenthesizedExpression",
    "TSAsExpression",
    "TSTypeAssertion",
    "TSNonNullExpression",
    "TSSatisfiesExpression",
  ])("looks through %s", (type) => {
    expect(isKnownEvidenceExpression(wrap(type, literal(1)))).toBe(true)
    expect(isKnownEvidenceExpression(wrap(type, identifier("a")))).toBe(false)
  })
})

describe("isPopulatedObjectExpression", () => {
  const populated = {
    properties: [{ type: "Property" }],
    type: "ObjectExpression",
  }
  const empty = { properties: [], type: "ObjectExpression" }

  it("accepts objects with at least one property", () => {
    expect(isPopulatedObjectExpression(populated)).toBe(true)
  })

  it("rejects empty objects and non-objects", () => {
    expect(isPopulatedObjectExpression(empty)).toBe(false)
    expect(isPopulatedObjectExpression({ type: "ArrayExpression" })).toBe(false)
  })

  it.each([
    "ParenthesizedExpression",
    "TSAsExpression",
    "TSTypeAssertion",
    "TSNonNullExpression",
  ])("looks through %s", (type) => {
    expect(isPopulatedObjectExpression(wrap(type, populated))).toBe(true)
  })

  it("does not look through satisfies", () => {
    expect(
      isPopulatedObjectExpression(wrap("TSSatisfiesExpression", populated))
    ).toBe(false)
  })
})

describe("resolveVariable", () => {
  const variable = { name: "x" }

  it("walks scopes upward until a binding is found", () => {
    const global = { set: new Map([["x", variable]]), upper: null }
    const inner = { set: new Map(), upper: { set: new Map(), upper: global } }
    const sourceCode = { getScope: () => inner }
    expect(resolveVariable(sourceCode, identifier("x"))).toBe(variable)
  })

  it("prefers the innermost binding", () => {
    const shadow = { name: "x" }
    const global = { set: new Map([["x", variable]]), upper: null }
    const inner = { set: new Map([["x", shadow]]), upper: global }
    expect(resolveVariable({ getScope: () => inner }, identifier("x"))).toBe(
      shadow
    )
  })

  it("returns null when no scope binds the name", () => {
    const global = { set: new Map([["y", variable]]), upper: null }
    expect(
      resolveVariable({ getScope: () => global }, identifier("x"))
    ).toBeNull()
  })
})

describe("isGlobalReflectMethodCall", () => {
  const globalSource = {
    getScope: () => ({ set: new Map(), upper: null }),
    isGlobalReference: () => true,
  }
  const reflect = identifier("Reflect")

  it("matches non-computed and computed method names", () => {
    expect(
      isGlobalReflectMethodCall(
        globalSource,
        member(reflect, identifier("get")),
        "get"
      )
    ).toBe(true)
    expect(
      isGlobalReflectMethodCall(
        globalSource,
        member(reflect, literal("get"), true),
        "get"
      )
    ).toBe(true)
  })

  it("rejects other method names and computed identifiers", () => {
    expect(
      isGlobalReflectMethodCall(
        globalSource,
        member(reflect, identifier("set")),
        "get"
      )
    ).toBe(false)
    expect(
      isGlobalReflectMethodCall(
        globalSource,
        member(reflect, identifier("get"), true),
        "get"
      )
    ).toBe(false)
  })

  it("rejects callees that are not member expressions", () => {
    expect(
      isGlobalReflectMethodCall(globalSource, identifier("get"), "get")
    ).toBe(false)
  })

  it("rejects objects other than an identifier named Reflect", () => {
    expect(
      isGlobalReflectMethodCall(
        globalSource,
        member(identifier("Reflex"), identifier("get")),
        "get"
      )
    ).toBe(false)
    expect(
      isGlobalReflectMethodCall(
        globalSource,
        member(member(identifier("globalThis"), reflect), identifier("get")),
        "get"
      )
    ).toBe(false)
  })

  it("accepts an unresolved or definition-less Reflect binding", () => {
    const unresolved = {
      getScope: () => ({ set: new Map(), upper: null }),
      isGlobalReference: () => false,
    }
    const implicit = {
      getScope: () => ({
        set: new Map([["Reflect", { defs: [] }]]),
        upper: null,
      }),
      isGlobalReference: () => false,
    }
    const callee = member(reflect, identifier("get"))
    expect(isGlobalReflectMethodCall(unresolved, callee, "get")).toBe(true)
    expect(isGlobalReflectMethodCall(implicit, callee, "get")).toBe(true)
  })

  it("rejects a locally declared Reflect", () => {
    const shadowed = {
      getScope: () => ({
        set: new Map([["Reflect", { defs: [{ type: "Variable" }] }]]),
        upper: null,
      }),
      isGlobalReference: () => false,
    }
    expect(
      isGlobalReflectMethodCall(
        shadowed,
        member(reflect, identifier("get")),
        "get"
      )
    ).toBe(false)
  })
})

describe("typeArgumentSubstitutions", () => {
  const caller = new Map([
    ["Outer", { substitutions: new Map(), type: stringType }],
  ])

  it("returns an empty map for non-generic declarations", () => {
    expect(
      typeArgumentSubstitutions({}, typeReference("Alias"), caller)
    ).toEqual(new Map())
  })

  it("binds explicit arguments with the caller's substitutions", () => {
    const declaration = { typeParameters: { params: [typeParameter("T")] } }
    const result = typeArgumentSubstitutions(
      declaration,
      typeReference("Alias", [unknownType]),
      caller
    )
    expect([...result.keys()]).toEqual(["T"])
    expect(result.get("T").type).toBe(unknownType)
    expect(result.get("T").substitutions).toBe(caller)
  })

  it("binds defaults with the substitutions of earlier parameters", () => {
    const tReference = typeReference("T")
    const declaration = {
      typeParameters: {
        params: [typeParameter("T"), typeParameter("U", tReference)],
      },
    }
    const result = typeArgumentSubstitutions(
      declaration,
      typeReference("Alias", [unknownType]),
      caller
    )
    const u = result.get("U")
    expect(u.type).toBe(tReference)
    expect(u.substitutions).not.toBe(caller)
    expect([...u.substitutions.keys()]).toEqual(["T"])
    expect(u.substitutions.get("T").type).toBe(unknownType)
  })

  it("snapshots earlier parameters instead of sharing the live map", () => {
    const declaration = {
      typeParameters: {
        params: [
          typeParameter("A", stringType),
          typeParameter("B", stringType),
          typeParameter("C", stringType),
        ],
      },
    }
    const result = typeArgumentSubstitutions(
      declaration,
      typeReference("Alias"),
      caller
    )
    expect([...result.get("A").substitutions.keys()]).toEqual([])
    expect([...result.get("B").substitutions.keys()]).toEqual(["A"])
    expect([...result.get("C").substitutions.keys()]).toEqual(["A", "B"])
  })

  it("returns null when a required argument is missing", () => {
    const declaration = {
      typeParameters: { params: [typeParameter("T"), typeParameter("U")] },
    }
    expect(
      typeArgumentSubstitutions(
        declaration,
        typeReference("Alias", [unknownType]),
        caller
      )
    ).toBeNull()
    expect(
      typeArgumentSubstitutions(declaration, typeReference("Alias"), caller)
    ).toBeNull()
  })

  it("ignores surplus arguments", () => {
    const declaration = { typeParameters: { params: [typeParameter("T")] } }
    const result = typeArgumentSubstitutions(
      declaration,
      typeReference("Alias", [unknownType, stringType]),
      caller
    )
    expect([...result.keys()]).toEqual(["T"])
  })
})

describe("bindsTypeParameter", () => {
  const visitorKeys = {
    TSArrayType: ["elementType"],
    TSInferType: ["typeParameter"],
    TSTypeReference: ["typeName", "typeArguments"],
    TSUnionType: ["types"],
  }

  it("detects declared type parameters", () => {
    const node = {
      type: "TSTypeAliasDeclaration",
      typeParameters: { params: [typeParameter("T")] },
    }
    expect(bindsTypeParameter(node, null, "T", visitorKeys)).toBe(true)
    expect(bindsTypeParameter(node, null, "U", visitorKeys)).toBe(false)
  })

  it("returns a falsy value for nodes without type parameters", () => {
    expect(
      bindsTypeParameter({ type: "TSTypeLiteral" }, null, "T", visitorKeys)
    ).toBeFalsy()
  })

  describe("mapped types", () => {
    const nameType = typeReference("K")
    const typeAnnotation = typeReference("K")
    const constraint = typeReference("Keys")
    const mapped = {
      constraint,
      key: identifier("K"),
      nameType,
      type: "TSMappedType",
      typeAnnotation,
    }

    it("bind the key inside the value and `as` clause", () => {
      expect(bindsTypeParameter(mapped, typeAnnotation, "K", visitorKeys)).toBe(
        true
      )
      expect(bindsTypeParameter(mapped, nameType, "K", visitorKeys)).toBe(true)
    })

    it("do not bind the key inside its own constraint", () => {
      expect(bindsTypeParameter(mapped, constraint, "K", visitorKeys)).toBe(
        false
      )
    })

    it("do not bind other names", () => {
      expect(bindsTypeParameter(mapped, typeAnnotation, "V", visitorKeys)).toBe(
        false
      )
    })
  })

  describe("conditional types", () => {
    const inferU = {
      type: "TSInferType",
      typeParameter: typeParameter("U"),
    }
    const extendsType = union(stringType, {
      elementType: inferU,
      type: "TSArrayType",
    })
    const trueType = typeReference("U")
    const falseType = typeReference("U")
    const conditional = {
      checkType: typeReference("T"),
      extendsType,
      falseType,
      trueType,
      type: "TSConditionalType",
    }

    it("bind nested infer names in the true branch", () => {
      expect(bindsTypeParameter(conditional, trueType, "U", visitorKeys)).toBe(
        true
      )
    })

    it("do not bind infer names in the false branch", () => {
      expect(bindsTypeParameter(conditional, falseType, "U", visitorKeys)).toBe(
        false
      )
    })

    it("do not bind names that are not inferred", () => {
      expect(bindsTypeParameter(conditional, trueType, "T", visitorKeys)).toBe(
        false
      )
    })

    it("ignore node types missing from visitor keys", () => {
      const hidden = {
        ...conditional,
        extendsType: { inner: inferU, type: "UnknownNode" },
      }
      expect(bindsTypeParameter(hidden, trueType, "U", visitorKeys)).toBe(false)
    })
  })
})
