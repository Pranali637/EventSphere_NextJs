import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

//ESLint is a code analysis tool that identifies potential mistakes, coding problems, and style issues in your JavaScript and TypeScript code.

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
 //globalIgnores() tells ESLint which files and folders not to check. It does not create those folders.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",//- /** → Matches everything inside that folder, including files and nested folders.
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
