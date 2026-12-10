import js from "@eslint/js";
import astro from "eslint-plugin-astro";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["**/node_modules/", ".cache/", "site/dist/", "site/.astro/", "social/dist/", "social/.astro/", "test-results/", "playwright-report/", ".local/"] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  // .astro 컴포넌트의 frontmatter와 스크립트도 같은 규칙으로 봅니다.
  ...astro.configs.recommended,
  {
    languageOptions: { globals: { ...globals.node } },
  },
  // 템플릿 식에서 `{조건 || <요소>}`는 조건이 참일 때 그 값(true 등)을 글자로 그립니다(F20, D156, #1654).
  // 조건부 렌더는 `{조건 && <요소>}`나 `{조건 ? <요소> : null}`로 씁니다.
  {
    files: ["**/*.astro"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXExpressionContainer > LogicalExpression[operator=/^(\\|\\||\\?\\?)$/][right.type=/^JSX(Element|Fragment)$/]",
          message: "`{조건 || <요소>}`는 조건 값을 글자로 그립니다. `{!조건 && <요소>}`나 삼항식으로 씁니다(D156).",
        },
      ],
    },
  },
);
