module.exports = {
    root: true,
    parser: "@typescript-eslint/parser",
    extends: [
      "eslint:recommended",
      "plugin:@typescript-eslint/recommended",
      "prettier"
    ],
    plugins: ["@typescript-eslint", "prettier"],
    env: {
      node: true,
      es6: true
    },
    rules: {
      "prettier/prettier": "error",
      "@typescript-eslint/no-unused-vars": ["error"],
      "no-console": "warn"
    }
  };
  