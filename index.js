/** @satisfies {import('oxlint').OxlintConfig} */
const config = {
  categories: {
    correctness: "error",
    suspicious: "warn",
  },
  env: {
    es2022: true,
    node: true,
  },
  rules: {},
};

export default config;
