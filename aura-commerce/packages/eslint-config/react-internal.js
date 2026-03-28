/** @type {import("eslint").Linter.Config} */
module.exports = {
  extends: ["./library.js"],
  rules: {
    "react-hooks/rules-of-hooks": "error",
    "react-hooks/exhaustive-deps": "warn",
  },
};
