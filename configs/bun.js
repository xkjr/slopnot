import oxlint from "./oxlint.js"

/**
 * The preset for `bun lint`, which reads an oxlint config with the rule set of
 * oxlint 1.87. It is the oxlint preset minus what that rule set rejects.
 *
 * @satisfies {import('oxlint').OxlintConfig}
 */
const config = {
  ...oxlint,
  rules: {
    ...oxlint.rules,
    // `allowMixedPromiseArrays` is newer than oxlint 1.87.
    "@typescript-eslint/await-thenable": "error",
  },
}

export default config
