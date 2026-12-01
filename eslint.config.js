import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

const interditDates = [
  {
    selector: "NewExpression[callee.name='Date']",
    message: "Pas de new Date( dans src/domaine : utiliser dates.ts.",
  },
  {
    selector: "CallExpression[callee.object.name='Date'][callee.property.name='parse']",
    message: "Pas de Date.parse( dans src/domaine : utiliser dates.ts.",
  },
];

export default tseslint.config(
  { ignores: ["dist", "dev-dist", "coverage", "design", "node_modules", "src/routeTree.gen.ts", "supabase"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { "react-hooks": reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // Un nom qui commence par « _ » est volontairement inutilisé (déstructuration pour écarter un champ).
      "@typescript-eslint/no-unused-vars": ["error", { varsIgnorePattern: "^_", argsIgnorePattern: "^_" }],
    },
  },
  {
    files: ["src/domaine/**/*.ts"],
    // dates.ts est le seul à lire un instant ; son test fabrique les instants de T18.
    ignores: ["src/domaine/dates.ts", "src/domaine/dates.test.ts"],
    rules: { "no-restricted-syntax": ["error", ...interditDates] },
  },
);
