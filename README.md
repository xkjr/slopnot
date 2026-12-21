# noslop

A strict [Oxlint](https://oxc.rs/docs/guide/usage/linter) config plus a custom JS plugin with rules aimed at patterns common in low-effort or machine-generated TypeScript: needless type widening, assertion chains, `unknown` leaking through contracts, and wasteful array/object idioms.

## What's included

- **Shareable config** (`index.js`): every rule is set to `error`. It enables the `typescript`, `import`, `jsx-a11y`, `oxc`, `promise`, `react`, `unicorn`, and `vitest` plugins and loads three JS plugins: `noslop` (this repo), `eslint-plugin-perfectionist`, and `eslint-plugin-no-only-tests`. Type-aware linting and type checking are on.
- **`noslop` plugin** (`plugins/`): 19 custom rules, exposed under the `noslop/` prefix.

## Usage

Install the package and its peer dependencies:

```sh
bun add -d github:xkjr/noslop oxlint eslint-plugin-perfectionist eslint-plugin-no-only-tests
```

Re-export the config from `oxlint.config.ts`:

```ts
import config from "noslop"

export default config
```

Run it:

```sh
bunx oxlint .
```
