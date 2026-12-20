# anti-slop

A strict [Oxlint](https://oxc.rs/docs/guide/usage/linter) config plus a custom JS plugin with rules aimed at patterns common in low-effort or machine-generated TypeScript: needless type widening, assertion chains, `unknown` leaking through contracts, and wasteful array/object idioms.

## What's included

- **Shareable config** (`index.js`): every rule is set to `error`. It enables the `typescript`, `import`, `jsx-a11y`, `oxc`, `promise`, `react`, `unicorn`, and `vitest` plugins and loads three JS plugins: `anti-slop` (this repo), `eslint-plugin-perfectionist`, and `eslint-plugin-no-only-tests`. Type-aware linting and type checking are on.
- **`anti-slop` plugin** (`plugins/`): 15 custom rules, exposed under the `anti-slop/` prefix.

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
