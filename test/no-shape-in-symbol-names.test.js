import { noShapeInSymbolNamesRule } from "../plugins/no-shape-in-symbol-names.js"
import { ruleTester } from "./rule-tester.js"

const shapeName = (name, shape, location = {}) => ({
  data: { name, shape },
  messageId: "shapeName",
  ...location,
})

ruleTester.run("no-shape-in-symbol-names", noShapeInSymbolNamesRule, {
  invalid: [
    // Shape suffixes.
    {
      code: "const userList = [];",
      errors: [
        shapeName("userList", "List", {
          column: 6,
          endColumn: 14,
          endLine: 1,
          line: 1,
        }),
      ],
      name: "List suffix",
    },
    {
      code: "const userArray = [];",
      errors: [shapeName("userArray", "Array")],
    },
    { code: "const userArr = [];", errors: [shapeName("userArr", "Arr")] },
    { code: "const userObj = {};", errors: [shapeName("userObj", "Obj")] },
    {
      code: "const userObject = {};",
      errors: [shapeName("userObject", "Object")],
    },
    { code: "const userDict = {};", errors: [shapeName("userDict", "Dict")] },
    {
      code: "const userDictionary = {};",
      errors: [shapeName("userDictionary", "Dictionary")],
    },
    {
      code: "const userMap = new Map();",
      errors: [shapeName("userMap", "Map")],
    },
    {
      code: "const userHashMap = new Map();",
      errors: [shapeName("userHashMap", "Map")],
    },
    {
      code: "const visitedSet = new Set();",
      errors: [shapeName("visitedSet", "Set")],
    },
    { code: 'const nameStr = "";', errors: [shapeName("nameStr", "Str")] },
    {
      code: 'const nameString = "";',
      errors: [shapeName("nameString", "String")],
    },
    {
      code: "const activeBool = true;",
      errors: [shapeName("activeBool", "Bool")],
    },
    {
      code: "const activeBoolean = true;",
      errors: [shapeName("activeBoolean", "Boolean")],
    },
    { code: "const countInt = 1;", errors: [shapeName("countInt", "Int")] },
    {
      code: "const userTuple = [1, 2];",
      errors: [shapeName("userTuple", "Tuple")],
    },
    {
      code: "const handlerFn = run;",
      errors: [shapeName("handlerFn", "Fn")],
    },
    {
      code: "const handlerFunc = run;",
      errors: [shapeName("handlerFunc", "Func")],
    },
    {
      code: "const handlerFunction = run;",
      errors: [shapeName("handlerFunction", "Function")],
    },

    // Hungarian prefixes.
    { code: 'const strName = "";', errors: [shapeName("strName", "str")] },
    { code: "const arrUsers = [];", errors: [shapeName("arrUsers", "arr")] },
    { code: "const objUser = {};", errors: [shapeName("objUser", "obj")] },
    {
      code: "const boolActive = true;",
      errors: [shapeName("boolActive", "bool")],
    },
    { code: "const fnHandler = run;", errors: [shapeName("fnHandler", "fn")] },
    {
      code: "const funcHandler = run;",
      errors: [shapeName("funcHandler", "func")],
    },
    { code: "const dictUsers = {};", errors: [shapeName("dictUsers", "dict")] },
    { code: "const intCount = 1;", errors: [shapeName("intCount", "int")] },

    // Casing styles.
    {
      code: "const USER_LIST = [];",
      errors: [shapeName("USER_LIST", "LIST")],
      name: "screaming snake case",
    },
    {
      code: "const user_list = [];",
      errors: [shapeName("user_list", "list")],
      name: "snake case",
    },
    {
      code: "const UserList = [];",
      errors: [shapeName("UserList", "List")],
      name: "pascal case",
    },
    {
      code: "const userIDList = [];",
      errors: [shapeName("userIDList", "List")],
      name: "acronym before suffix",
    },
    {
      code: "const $userList = [];",
      errors: [shapeName("$userList", "List")],
      name: "leading dollar",
    },

    // Binding positions.
    {
      code: "let userList;",
      errors: [shapeName("userList", "List")],
      name: "uninitialized declaration",
    },
    {
      code: "function f(userList) {}",
      errors: [shapeName("userList", "List", { column: 11 })],
      name: "function parameter",
    },
    {
      code: "const f = (userList: string[]) => userList;",
      errors: [shapeName("userList", "List")],
      name: "typed arrow parameter",
    },
    {
      code: "function f(userList = []) {}",
      errors: [shapeName("userList", "List")],
      name: "parameter with default",
    },
    {
      code: "function f(...argList) {}",
      errors: [shapeName("argList", "List")],
      name: "rest parameter",
    },
    {
      code: "class Store { constructor(private userMap: Map<string, string>) {} }",
      errors: [shapeName("userMap", "Map")],
      name: "parameter property",
    },
    {
      code: "const { userList } = store;",
      errors: [shapeName("userList", "List")],
      name: "object destructuring shorthand",
    },
    {
      code: "const { users: userList } = store;",
      errors: [shapeName("userList", "List", { column: 15 })],
      name: "object destructuring rename reports the local binding",
    },
    {
      code: "const { a: { userList } } = store;",
      errors: [shapeName("userList", "List")],
      name: "nested destructuring",
    },
    {
      code: "const [userList = []] = rows;",
      errors: [shapeName("userList", "List")],
      name: "array destructuring with default",
    },
    {
      code: "const { ...restObj } = store;",
      errors: [shapeName("restObj", "Obj")],
      name: "object rest",
    },
    {
      code: "const [...itemArr] = rows;",
      errors: [shapeName("itemArr", "Arr")],
      name: "array rest",
    },
    {
      code: "for (const itemObj of items) {}",
      errors: [shapeName("itemObj", "Obj")],
      name: "for-of binding",
    },
    {
      code: "try {} catch (errorObj) {}",
      errors: [shapeName("errorObj", "Obj")],
      name: "catch parameter",
    },
    {
      code: "class Store { userList = []; }",
      errors: [shapeName("userList", "List")],
      name: "class field",
    },
    {
      code: "class Store { #userList = []; }",
      errors: [shapeName("userList", "List")],
      name: "private class field",
    },
    {
      code: "class Store { static userMap = new Map(); }",
      errors: [shapeName("userMap", "Map")],
      name: "static class field",
    },
    {
      code: "interface Service { run(userList: string[]): void }",
      errors: [shapeName("userList", "List")],
      name: "method signature parameter",
    },
    {
      code: "type Handler = (userList: string[]) => void;",
      errors: [shapeName("userList", "List")],
      name: "function type parameter",
    },
    {
      code: "const a = 1, userList = [];",
      errors: [shapeName("userList", "List", { column: 13 })],
      name: "second declarator",
    },
  ],
  valid: [
    "const users = [];",
    "const usersById = new Map();",
    "const visited = new Set();",
    "const name = '';",
    "const active = true;",
    // A lone shape word is not a compound name.
    "const list = [];",
    "const map = new Map();",
    "const fn = run;",
    "const str = '';",
    // Shape words inside other words.
    "const offset = 1;",
    "const reset = true;",
    "const internal = 1;",
    "const strict = true;",
    "const objective = '';",
    "const functional = true;",
    "const mapping = {};",
    "const listener = run;",
    "const arrival = 1;",
    "const boolish = 1;",
    // Verbs that share a prefix with shape words.
    "const listUsers = () => [];",
    "function mapUsers(users) { return users; }",
    "function setUserList(next) {}",
    "const toUserMap = function () {};",
    "class Store { userList() { return []; } }",
    {
      code: 'class Store { "userList" = []; 0 = 1; }',
      name: "string and numeric literal class keys",
    },
    "class Store { buildMap = () => new Map(); }",
    "class Store { toStringList = function () {}; }",
    "class Store { static { this.userList = []; } }",
    // Non-binding identifiers.
    "store.userList.push(1);",
    "const value = { userList: [] };",
    "type UserList = string[];",
    "interface UserMap { id: string }",
    "interface Store { userList: string[] }",
    "class Store { [userList] = []; }",
    'import { userList } from "./users";',
    "export { users as userList };",
    "label: for (;;) { break label; }",
    "const lineNumber = 1;",
    "const passwordHash = '';",
    "const auditRecord = {};",
  ],
})
