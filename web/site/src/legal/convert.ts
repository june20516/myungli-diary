// 법적 문서 원문(docs/legal/<언어>/<이름>.md)을 HTML 조각으로 바꿉니다(D162 ③, V145).
import MarkdownIt, { type MarkdownIt as MarkdownParser, type Token } from "markdown-it";
import { checkPlaceholders } from "./business.ts";

export interface ConvertedDocument {
  /** 첫 1단계 제목의 글자. */
  readonly title: string;
  readonly html: string;
}

/** 제목 끝의 속성 표기 `{…}`. 빈자리 표기 `{{…}}`는 걸리지 않습니다. */
const HEADING_ATTRIBUTES = /\s*\{([^{}]*)\}\s*$/;
const HEADING_ID = /^#([a-z0-9-]+)$/;
/**
 * 글 속 주소와 메일(GFM 자동 링크). 뒤에 조사가 바로 붙는 글("…app으로")이 있어 ASCII 글자까지만 봅니다.
 * markdown-it의 linkify는 그런 조사를 도메인에 넣어 쓰지 않습니다. 끝의 문장 부호는 주소에 넣지 않습니다.
 */
const AUTOLINK = /(?:https?:\/\/|www\.)[\w./?=&%#~+:@-]*[\w/=&%#~+-]|[\w.+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]+/gi;

/** 꾸밈을 뺀 글자. */
function plainText(inline: Token | undefined): string {
  return (inline?.children ?? [])
    .map((token) => (token.type === "softbreak" || token.type === "hardbreak" ? " " : token.content))
    .join("")
    .trim();
}

/** 제목 끝의 `{#id}`를 떼어 id 속성으로 옮깁니다. 다른 속성은 받지 않습니다. */
function applyHeadingIds(tokens: readonly Token[]): void {
  tokens.forEach((heading, index) => {
    const inline = tokens[index + 1];
    if (heading.type !== "heading_open" || inline === undefined) return;
    const attributes = HEADING_ATTRIBUTES.exec(inline.content);
    if (attributes === null) return;
    const id = HEADING_ID.exec(attributes[1] ?? "")?.[1];
    if (id === undefined) throw new Error(`제목 속성은 id만 쓸 수 있습니다: ${inline.content}`);
    heading.attrSet("id", id);
    inline.content = inline.content.slice(0, attributes.index);
  });
}

/** 표 본문 칸에 같은 열의 머리 글자를 data-label로 붙입니다(좁은 폭에서 카드로 쌓을 때 씀). */
function labelTableCells(tokens: readonly Token[]): void {
  let labels: string[] = [];
  let column = 0;
  tokens.forEach((token, index) => {
    if (token.type === "table_open") labels = [];
    if (token.type === "tr_open") column = 0;
    if (token.type === "th_open") labels.push(plainText(tokens[index + 1]));
    if (token.type === "td_open") {
      token.attrSet("data-label", labels[column] ?? "");
      column += 1;
    }
  });
}

function autolinkHref(text: string): string {
  if (/^https?:/i.test(text)) return text;
  return /^www\./i.test(text) ? `http://${text}` : `mailto:${text}`;
}

function textToken(content: string): Token {
  const token = new MarkdownIt.Token("text", "", 0);
  token.content = content;
  return token;
}

/** 글자 token 하나를 주소마다 끊어 링크 token을 끼웁니다. */
function autolinkText(content: string): Token[] {
  const tokens: Token[] = [];
  let end = 0;
  for (const match of content.matchAll(AUTOLINK)) {
    const open = new MarkdownIt.Token("link_open", "a", 1);
    open.attrSet("href", autolinkHref(match[0]));
    tokens.push(textToken(content.slice(end, match.index)), open, textToken(match[0]), new MarkdownIt.Token("link_close", "a", -1));
    end = match.index + match[0].length;
  }
  return [...tokens, textToken(content.slice(end))];
}

/** 링크 밖의 글자에 자동 링크를 겁니다. */
function autolink(tokens: readonly Token[]): void {
  for (const inline of tokens) {
    if (inline.children === null) continue;
    let insideLink = false;
    inline.children = inline.children.flatMap((token) => {
      if (token.type === "link_open") insideLink = true;
      if (token.type === "link_close") insideLink = false;
      return token.type === "text" && !insideLink ? autolinkText(token.content) : [token];
    });
  }
}

function rejectRawHtml(tokens: readonly Token[]): void {
  const raw = tokens.flatMap((token) => [token, ...(token.children ?? [])]).find((token) => token.type === "html_block" || token.type === "html_inline");
  if (raw !== undefined) throw new Error(`원문에 raw HTML을 쓸 수 없습니다: ${raw.content.trim()}`);
}

function createMarkdown(): MarkdownParser {
  // html을 켜는 까닭은 raw HTML을 글자로 흘려보내지 않고 token으로 찾아 막기 위해서입니다(rejectRawHtml).
  const markdown = new MarkdownIt({ html: true });
  markdown.core.ruler.after("block", "heading-ids", (state) => applyHeadingIds(state.tokens));
  markdown.core.ruler.push("autolink", (state) => autolink(state.tokens));
  markdown.core.ruler.push("table-labels", (state) => labelTableCells(state.tokens));
  return markdown;
}

const markdown = createMarkdown();

/** 원문 하나를 바꿉니다. 빈자리 표기는 그대로 남기고, 모르는 표기가 있으면 오류입니다. */
export function convertLegal(source: string): ConvertedDocument {
  const tokens = markdown.parse(source, {});
  rejectRawHtml(tokens);
  const titleIndex = tokens.findIndex((token) => token.type === "heading_open" && token.tag === "h1");
  const title = titleIndex === -1 ? "" : plainText(tokens[titleIndex + 1]);
  if (title === "") throw new Error("1단계 제목(# …)이 없습니다");
  const html = markdown.renderer.render(tokens, markdown.options, {});
  checkPlaceholders(`${title}\n${html}`);
  return { title, html };
}
