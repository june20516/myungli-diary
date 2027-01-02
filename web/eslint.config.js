import js from "@eslint/js";
import astro from "eslint-plugin-astro";
import globals from "globals";
import tseslint from "typescript-eslint";

/** files에서 group을 import하지 못하게 합니다. */
function tossLayer(files, ignores, group, message) {
  return [{ files, ignores, rules: { "no-restricted-imports": ["error", { patterns: [{ group, message }] }] } }];
}

export default tseslint.config(
  { ignores: ["**/node_modules/", ".cache/", "site/dist/", "site/.astro/", "social/dist/", "social/.astro/", "toss/dist/", "test-results/", "playwright-report/", ".local/"] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  // .astro 컴포넌트의 frontmatter와 스크립트도 같은 규칙으로 봅니다.
  ...astro.configs.recommended,
  {
    languageOptions: { globals: { ...globals.node } },
  },
  // 토스판(web/toss)의 의존 방향(spec 4절). 토스 SDK는 연결부 하나에서만 부르고, 구매 순서와 리포트 본문은 바깥을 모릅니다.
  { files: ["toss/src/**/*.{ts,tsx}"], languageOptions: { globals: { ...globals.browser } } },
  // vite.config.ts의 지원 범위는 chrome107이고, 이 메서드들은 Chrome 110부터입니다. 빌드는 문법만 바꾸고 메서드는 채우지 않습니다.
  {
    files: ["toss/src/**/*.{ts,tsx}"],
    rules: { "no-restricted-properties": ["error", ...["toSorted", "toReversed", "toSpliced"].map((property) => ({ property, message: "chrome107에 없습니다. 복사한 배열을 sort, reverse, splice로 바꿉니다." }))] },
  },
  ...tossLayer(["toss/src/**/*.{ts,tsx}"], ["toss/src/toss/real.ts"], ["@apps-in-toss/*", "@toss/*"], "토스 SDK는 src/toss/real.ts에서만 부릅니다."),
  ...tossLayer(["toss/src/purchase/**"], [], ["@apps-in-toss/*", "@toss/*", "react", "react-dom", "**/screens/**", "**/real.ts", "**/http.ts"], "구매 순서는 화면과 진짜 연결부를 모릅니다(port.ts만)."),
  ...tossLayer(["toss/src/report/**"], [], ["@apps-in-toss/*", "@toss/*", "../toss/**", "**/purchase/**", "**/api/**", "**/screens/**"], "리포트 본문은 토스, 구매, server를 모릅니다."),
  ...tossLayer(["toss/src/birth/**"], [], ["@apps-in-toss/*", "@toss/*", "react", "**/toss/**", "**/purchase/**", "**/api/**", "**/screens/**"], "사주 입력 검사는 순수 코드입니다."),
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
