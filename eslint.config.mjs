import { defineConfig, globalIgnores } from "eslint/config";

import tseslint from "typescript-eslint";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

export default defineConfig([
  {
    files: [tseslint.globs.jsts],
    extends: [
      tseslint.configs.recommendedTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    languageOptions: { parserOptions: { projectService: true } },
  },
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/ban-ts-comment": "off",
      "@typescript-eslint/no-unused-vars": "off",
      "react-hooks/exhaustive-deps": "off",
      // New stricter rules pulled in by eslint-config-next 16's react-hooks bump
      // (React Compiler readiness checks). Pre-existing code predates them;
      // fixing every flagged hook is out of scope for the Next 16 upgrade.
      "react-hooks/purity": "off",
      "react-hooks/set-state-in-effect": "off",
      "@next/next/no-html-link-for-pages": "off",
      "@next/next/no-img-element": "off",
      "react/no-unescaped-entities": "off",

      "@typescript-eslint/no-deprecated": "error",

      // `||` on text, numbers and booleans is often deliberate here: an empty
      // form value or a 0 should fall through too, and `??` would keep it.
      "@typescript-eslint/prefer-nullish-coalescing": [
        "error",
        {
          ignorePrimitives: {
            string: true,
            number: true,
            boolean: true,
            bigint: true,
          },
        },
      ],
    },
  },
  globalIgnores([
    "node_modules/**",
    ".next/**",
    ".next-*/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".husky/",
    "*.config.mjs",
    "src/__generated__",
    "scripts/css-stub.mjs",
  ]),
]);
