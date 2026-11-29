import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "android", "ios", ".claude"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      "@typescript-eslint/no-unused-vars": "off",
    },
  },
  {
    // Fast-refresh only: shadcn files export variants/helpers, providers export their hook, and entry-server is a build-time prerender entry.
    files: ["src/components/ui/**/*.tsx", "src/contexts/**/*.tsx", "src/entry-server.tsx"],
    rules: {
      "react-refresh/only-export-components": "off",
    },
  },
  {
    // Money maths lives in the Settlement module, so every screen rounds and balances to the cent the same way.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/lib/settlement/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "BinaryExpression[operator='/'][right.value=100][left.type='CallExpression'][left.callee.object.name='Math'][left.callee.property.name='round']",
          message: "Round money with roundToCent from '@/lib/settlement/settle'.",
        },
        {
          selector:
            "BinaryExpression[operator=/^<=?$/][right.value=0.01][left.type='CallExpression'][left.callee.object.name='Math'][left.callee.property.name='abs']",
          message: "Compare money with isBalanced from '@/lib/settlement/settle' (exact to the cent).",
        },
      ],
    },
  },
);
