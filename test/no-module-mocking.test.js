import { noModuleMockingRule } from "../plugins/no-module-mocking.js"
import { ruleTester } from "./rule-tester.js"

const moduleMock = (call, location = {}) => ({
  data: { call },
  messageId: "moduleMock",
  ...location,
})

ruleTester.run("no-module-mocking", noModuleMockingRule, {
  invalid: [
    {
      code: 'vi.mock("./db");',
      errors: [
        moduleMock("vi.mock", {
          column: 0,
          endColumn: 15,
          endLine: 1,
          line: 1,
        }),
      ],
      name: "global vi.mock",
    },
    {
      code: 'import { vi } from "vitest";\nvi.mock("./db", () => ({ query: vi.fn() }));',
      errors: [moduleMock("vi.mock", { line: 2 })],
      name: "imported vi with a factory",
    },
    {
      code: 'import { vi as vitest } from "vitest";\nvitest.mock("./db");',
      errors: [moduleMock("vi.mock")],
      name: "renamed vi import",
    },
    { code: 'vi.doMock("./db");', errors: [moduleMock("vi.doMock")] },
    { code: 'vi.unmock("./db");', errors: [moduleMock("vi.unmock")] },
    { code: 'vi.doUnmock("./db");', errors: [moduleMock("vi.doUnmock")] },
    {
      code: 'await vi.importMock("./db");',
      errors: [moduleMock("vi.importMock")],
    },
    { code: 'vi["mock"]("./db");', errors: [moduleMock("vi.mock")] },
    { code: 'vi?.mock("./db");', errors: [moduleMock("vi.mock")] },
    { code: 'jest.mock("./db");', errors: [moduleMock("jest.mock")] },
    {
      code: 'import { jest } from "@jest/globals";\njest.mock("./db");',
      errors: [moduleMock("jest.mock", { line: 2 })],
      name: "imported jest",
    },
    { code: 'jest.doMock("./db");', errors: [moduleMock("jest.doMock")] },
    { code: 'jest.unmock("./db");', errors: [moduleMock("jest.unmock")] },
    { code: 'jest.dontMock("./db");', errors: [moduleMock("jest.dontMock")] },
    {
      code: 'jest.setMock("./db", {});',
      errors: [moduleMock("jest.setMock")],
    },
    {
      code: 'jest.unstable_mockModule("./db", () => ({}));',
      errors: [moduleMock("jest.unstable_mockModule")],
    },
    {
      code: 'jest.requireMock("./db");',
      errors: [moduleMock("jest.requireMock")],
    },
    {
      code: 'jest.createMockFromModule("./db");',
      errors: [moduleMock("jest.createMockFromModule")],
    },
    {
      code: "jest.enableAutomock();",
      errors: [moduleMock("jest.enableAutomock")],
    },
    {
      code: 'import { mock } from "bun:test";\nmock.module("./db", () => ({}));',
      errors: [moduleMock("mock.module", { line: 2 })],
      name: "bun:test mock.module",
    },
    {
      code: 'import { mock } from "node:test";\nmock.module("./db", {});',
      errors: [moduleMock("mock.module")],
      name: "node:test mock.module",
    },
    {
      code: 'import { mock as m } from "bun:test";\nm.module("./db", () => ({}));',
      errors: [moduleMock("mock.module")],
      name: "renamed mock import",
    },
    {
      code: 'import { test } from "node:test";\ntest("x", (t) => { t.mock.module("./db", {}); });',
      errors: [moduleMock("mock.module")],
      name: "node:test context mock.module",
    },
    {
      code: 'context.mock["module"]("./db", {});',
      errors: [moduleMock("mock.module")],
      name: "any object's mock.module tracker",
    },
    {
      code: 'describe("x", () => { beforeEach(() => { vi.mock("./db"); }); });',
      errors: [moduleMock("vi.mock")],
      name: "nested in test hooks",
    },
  ],
  valid: [
    "vi.fn();",
    'vi.spyOn(service, "run");',
    "vi.useFakeTimers();",
    "vi.hoisted(() => ({}));",
    "jest.fn();",
    'jest.spyOn(service, "run");',
    "vi.mock;",
    'vi[method]("./db");',
    'other.mock("./db");',
    'mock("./db");',
    'mock.module("./db");',
    {
      code: 'import { mock } from "./helpers";\nmock.module("./db");',
      name: "mock imported from a non-test module",
    },
    {
      code: 'const vi = { mock() {} };\nvi.mock("./db");',
      name: "locally declared vi",
    },
    {
      code: 'function f(jest) { jest.mock("./db"); }',
      name: "jest parameter",
    },
    {
      code: 'import { vi } from "./fake";\nvi.mock("./db");',
      name: "vi imported from a non-test module",
    },
    'import { mock } from "bun:test";\nconst spy = mock(() => 1);',
  ],
})
