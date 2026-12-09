// 문장 검토 도구 내보내기(AQ2-WB3, E12): writing이 받는 형태(문구 키, 상태, 원문, 요청 종류, 새 문장, 메모).
// 저장은 store.ts(artifact DB나 이 브라우저). 여기서는 복사용 글(Markdown, JSON)만 만듭니다.

export const REQUEST_KINDS = ["edit", "regenerate", "feedback"] as const;
export type RequestKind = (typeof REQUEST_KINDS)[number];

/** 요청 종류의 표 이름. 작업 문서에만 쓰는 글이라 writing 원고가 아닙니다. */
export const REQUEST_KIND_LABEL: Readonly<Record<RequestKind, string>> = { edit: "고침", regenerate: "재생성 요청", feedback: "피드백" };

export interface ReviewItem {
  readonly testId: string;
  /** 원고 키(같은 문장이 여러 키에 있으면 쉼표로). */
  readonly key: string;
  /** 화면 상태 id(예: `start`, `q3`, `result-mine-birth`). */
  readonly state: string;
  /** 결과지 상태일 때 결과 id. */
  readonly resultId: string | null;
  readonly original: string;
  readonly kind: RequestKind;
  /** 고침일 때 새 문장. */
  readonly text: string;
  readonly memo: string;
}

/** 표 칸 안의 줄바꿈과 세로 막대를 Markdown 표가 깨지지 않게 바꿉니다. */
const cell = (text: string): string => text.replace(/\|/g, "\\|").replace(/\r?\n/g, "<br>");

export function toMarkdown(items: readonly ReviewItem[]): string {
  const head = ["테스트", "원고 키", "상태", "결과", "요청", "원문", "새 문장", "메모"];
  const rows = items.map((item) =>
    [item.testId, `\`${item.key}\``, item.state, item.resultId ?? "", REQUEST_KIND_LABEL[item.kind], item.original, item.text, item.memo].map(cell),
  );
  return [head, head.map(() => "---"), ...rows].map((row) => `| ${row.join(" | ")} |`).join("\n");
}

export function toJson(items: readonly ReviewItem[]): string {
  return JSON.stringify(items, null, 2);
}
