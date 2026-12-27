# @xkjr/slopnot

## 1.1.0

### Minor Changes

- 337c540: Support `bun lint`. `@xkjr/slopnot/bun` is the preset for Bun's built-in linter, `@xkjr/slopnot/oxlint` names the Oxlint preset (still the default export of `@xkjr/slopnot`), and `@xkjr/slopnot/plugin` exports the rules on their own for a `bunfig.toml` or ESLint-style setup. The presets now ship type declarations, and `oxlint` is an optional peer dependency.

## 1.0.1

### Patch Changes

- a583dbf: Add the `repository` field to `package.json` so the npm page links to the source and releases carry provenance.
