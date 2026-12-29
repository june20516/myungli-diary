// 원고가 오기 전의 말. 첫머리를 켜기 전에 docs/identity/writing의 자리로 바꿉니다(#1991).
export const DRAFT = {
  previous: "이전",
  next: "다음",
  finish: "리포트 읽기",
  skip: "건너뛰고 글로 읽기",
  restart: "처음부터 다시 보기",
  replay: "첫 이야기 다시 보기",
  position: (at: number, all: number) => `${String(all)}장면 가운데 ${String(at)}번째`,
} as const;
