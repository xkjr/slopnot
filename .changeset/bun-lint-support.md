---
"@xkjr/slopnot": minor
---

Support `bun lint`. `@xkjr/slopnot/bun` is the preset for Bun's built-in linter, `@xkjr/slopnot/oxlint` names the Oxlint preset (still the default export of `@xkjr/slopnot`), and `@xkjr/slopnot/plugin` exports the rules on their own for a `bunfig.toml` or ESLint-style setup. The presets now ship type declarations, and `oxlint` is an optional peer dependency.
