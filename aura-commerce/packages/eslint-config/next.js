/** @type {import("eslint").Linter.Config} */
module.exports = {
  extends: [
    "./library.js",
    "plugin:@typescript-eslint/recommended-type-checked",
    "plugin:@typescript-eslint/stylistic-type-checked",
  ],
  parserOptions: {
    project: true,
  },
};
