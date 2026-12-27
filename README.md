# slopnot

A strict lint preset for JS and TS projects, for [Oxlint](https://oxc.rs/docs/guide/usage/linter) and [`bun lint`](https://bun.com/docs/lint). It extends from [@nkzw/oxlint-config](https://github.com/nkzw-tech/oxlint-config) and adds extra rules for type safety.

## Usage

Both linters read the preset from an `oxlint.config.ts`. The rules are the same, pick the entry point of the linter that runs it.

### Oxlint

```sh
bun add -d @xkjr/slopnot oxlint eslint-plugin-perfectionist eslint-plugin-no-only-tests
```

```ts
// oxlint.config.ts
import config from "@xkjr/slopnot/oxlint"

export default config
```

If using Node.js 22, a minimum version of 22.18 is required to load `oxlint.config.ts` without extra flags, Node.js 24 is fully compatible.

### bun lint

Requires Bun 1.5 or later. The `oxlint` package is not needed.

```sh
bun add -d @xkjr/slopnot eslint-plugin-perfectionist eslint-plugin-no-only-tests
```

```ts
// oxlint.config.ts
import config from "@xkjr/slopnot/bun"

export default config
```

If `package.json` has a `lint` script, set it to `bun lint`, otherwise `bun lint` runs that script instead of the linter.

`bun lint` uses the rule set of Oxlint 1.87, so `@xkjr/slopnot/bun` leaves out the one option that is newer: `await-thenable` also reports a `Promise.all` over an array that mixes promises and plain values.

### Rules only

`@xkjr/slopnot/plugin` is the ESLint-style plugin without the preset. To pick single rules with Bun's own lint config:

```toml
# bunfig.toml
[lint]
plugins = ["@xkjr/slopnot/plugin"]

[lint.rules]
"slopnot/no-instanceof" = "error"
```

## Migrating an existing project

1. Switch to the preset in one commit, temporarily turn off newly failing rules.
2. For each rule, use one commit to enable it with fixes or explain why it stays off. Rules that don't fit the project can stay off.
3. Open one pull or merge request for the migration and squash it when merging.

## Rule behavior

- Every enabled rule reports as an error. The `correctness` category is turned off, so only rules listed in the config run.
- Linting is type-aware and type-checked (`typeAware`, `typeCheck`). Unused disable directives are errors, as are blanket `eslint-disable` comments.
- `any` and `@ts-` comments are banned. `unknown` is not allowed in function parameters (outside type guards), return types, type aliases or dictionary value types.
- Runtime type inspection is banned: `typeof`, `instanceof`, `Reflect.get` and `Reflect.apply`. Parse external input at its boundary and pass the parsed type on.
- Type assertions cannot be chained (`x as unknown as T`), and a known value cannot be widened to a broad type or widened and then asserted back to a narrower one.
- Promises must be handled: `no-misused-promises` and `await-thenable` apply everywhere, `no-floating-promises` applies in TypeScript files.
- Tests cannot mock modules (`vi.mock`, `jest.mock`, `mock.module`) or commit `.only`. `expect.poll` must be awaited.
- Adjacent `.filter().map()` passes, accumulator copies inside `reduce`, and conditional empty-object spreads (`...(cond ? {...} : {})`) are errors.
- Object keys, interfaces, object types, enums and JSX props must be sorted. Array types use the generic form (`Array<T>`).
- React rules cover hooks, exhaustive deps and the React Compiler checks. `useEffect` requires a dependency array, and ternaries are not allowed in JSX children.
