import { describe, expect, test } from "vitest";
import { convertLegal } from "../src/legal/convert.ts";

describe("convertLegal", () => {
  test("첫 1단계 제목이 title, 꾸밈은 글자만", () => {
    expect(convertLegal("# 이용약관 *명리일기*\n\n본문\n").title).toBe("이용약관 명리일기");
  });

  test("제목의 {#id}만 id가 되고 표기는 보이지 않음", () => {
    const { html } = convertLegal("# 처리방침\n\n> [칸](#web-visitors)\n\n## 2. 항목\n\n### 웹 사이트 방문자 {#web-visitors}\n");
    expect(html).toContain('<h3 id="web-visitors">웹 사이트 방문자</h3>');
    expect(html).toContain("<h2>2. 항목</h2>");
    expect(html).toContain('<a href="#web-visitors">칸</a>');
  });

  test("표 본문 칸에 같은 열 머리 글자(꾸밈 없이, 이스케이프)", () => {
    const { html } = convertLegal('# 처리방침\n\n| 받는 자 | **이전** 국가 | "연락" & 처 |\n| --- | --- | --- |\n| Google | 미국 | a |\n| Sentry | 미국 | b |\n');
    expect(html).toContain("<th>받는 자</th>");
    expect(html).toContain('<td data-label="받는 자">Google</td>');
    expect(html).toContain('<td data-label="이전 국가">미국</td>');
    expect(html).toContain('<td data-label="&quot;연락&quot; &amp; 처">a</td>');
    expect(html).toContain('<td data-label="받는 자">Sentry</td>');
  });

  test("https 주소와 메일은 링크, 도메인 글자는 그대로", () => {
    const { html } = convertLegal("# 약관\n\nhttps://example.com/a 와 support@example.com 과 example.com\n");
    expect(html).toContain('<a href="https://example.com/a">https://example.com/a</a>');
    expect(html).toContain('<a href="mailto:support@example.com">support@example.com</a>');
    expect(html).toContain("과 example.com</p>");
  });

  test("조사가 붙은 메일과 www 주소도 주소까지만 링크", () => {
    const { html } = convertLegal("# 약관\n\n메일은 support@example.app으로, 기관은 www.example.go.kr에서, 주소는 https://example.com/b.\n");
    expect(html).toContain('<a href="mailto:support@example.app">support@example.app</a>으로');
    expect(html).toContain('<a href="http://www.example.go.kr">www.example.go.kr</a>에서');
    expect(html).toContain('<a href="https://example.com/b">https://example.com/b</a>.</p>');
  });

  test("이미 링크이거나 코드인 글은 다시 링크하지 않음", () => {
    const { html } = convertLegal("# 약관\n\n[www.example.com](https://example.com/) `www.example.com`\n");
    expect(html).toContain('<p><a href="https://example.com/">www.example.com</a> <code>www.example.com</code></p>');
  });

  test("아는 빈자리는 그대로 남음", () => {
    expect(convertLegal("# 약관\n\n* 상호: {{business.name}}\n").html).toContain("상호: {{business.name}}");
  });

  test.each([
    ["1단계 제목 없음", "## 약관\n", /1단계 제목/],
    ["raw HTML 블록", "# 약관\n\n<div>x</div>\n", /raw HTML/],
    ["raw HTML 인라인", "# 약관\n\n글 <b>x</b>\n", /raw HTML/],
    ["HTML 주석", "# 약관\n\n<!-- 메모 -->\n", /raw HTML/],
    ["표 칸 안 raw HTML", "# 약관\n\n| 가 |\n| --- |\n| 나<br>다 |\n", /raw HTML/],
    ["id 밖의 제목 속성", '# 약관\n\n## 항목 {.wide onclick="x"}\n', /제목 속성은 id만/],
    ["모르는 빈자리", "# 약관\n\n{{business.phone}}\n", /모르는 빈자리 표기 \{\{business\.phone\}\}/],
    ["표기 밖 중괄호", "# 약관\n\n{{ business.name }\n", /빈자리 표기 밖/],
  ])("%s은 오류", (_name, source, message) => {
    expect(() => convertLegal(source)).toThrow(message);
  });
});
