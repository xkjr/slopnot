# anti-slop

A strict [Oxlint](https://oxc.rs/docs/guide/usage/linter) config plus a custom JS plugin with rules aimed at patterns common in low-effort or machine-generated TypeScript: needless type widening, assertion chains, `unknown` leaking through contracts, and wasteful array/object idioms.

## What's included

- **Shareable config** (`index.js`): every rule is set to `error`. It enables the `typescript`, `import`, `jsx-a11y`, `oxc`, `promise`, `react`, `unicorn`, and `vitest` plugins and loads three JS plugins: `anti-slop` (this repo), `eslint-plugin-perfectionist`, and `eslint-plugin-no-only-tests`. Type-aware linting and type checking are on.
- **`anti-slop` plugin** (`plugins/`): the custom rules listed below.

## Usage

Install the package and its peer dependencies:

```sh
bun add -d github:xkjr/anti-slop oxlint eslint-plugin-perfectionist eslint-plugin-no-only-tests
```

Re-export the config from `oxlint.config.ts`:

```ts
import config from "anti-slop"

export default config
```

Run it:

```sh
bunx oxlint .
```

## Rules

All rules live under the `anti-slop/` prefix.

| Rule | Disallows |
| --- | --- |
| `no-array-filter-map` | Adjacent array `filter`/`map` passes; use lazy iterator helpers or a single transformation. |
| `no-chained-type-asserts` | Chained `as` and angle-bracket type assertions, including parenthesized chains. |
| `no-conditional-empty-object-spread` | Object spreads that conditionally spread `{}` to omit fields. |
| `no-instanceof` | The `instanceof` operator, except against classes named `*Error` or `*Exception`. |
| `no-known-value-widening` | Syntactically known values flowing into explicitly broad or anonymous target types that discard useful type information. |
| `no-object-params` | Parameters typed as `object` (directly, in a union, or via a local alias); use a specific type and parse input at its boundary. |
| `no-reduce-accumulator-copy` | Copying a growing `reduce` accumulator with `Object.assign`, `Array.from`, or array copy methods. |
| `no-reflect-apply` | `Reflect.apply`; call typed functions directly or put dynamic dispatch behind an interface. |
| `no-reflect-get` | `Reflect.get`; use typed property access or parse dynamic input into a domain type. |
| `no-ternary-in-jsx` | Ternary expressions inside JSX children. |
| `no-unknown-returns` | Functions whose explicit return type is `unknown` or `Promise<unknown>`. |
| `no-unknown-type-aliases` | Type aliases that resolve to `unknown`; `unknown` must stay visible at an allowed boundary. |
| `no-unsafe-dict-type` | Dictionary types whose value type is `unknown`, `any`, `object`, `{}`, or a union/alias containing one of them. |
| `no-wide-then-assert` | Local `const` flows that widen a known value and then assert the widened binding back to a narrower type. |
| `require-use-effect-arguments` | React `useEffect` calls without a dependency array. |

## Development

```sh
bun install
bun run test     # vitest
bun run lint     # oxlint on this repo, using its own config
bun run format   # oxfmt
```

Each rule has a matching test file in `test/`. Shared AST and type helpers live in `shared/`.
