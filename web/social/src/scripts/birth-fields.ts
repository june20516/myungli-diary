// BirthFields.astro 칸의 값 읽기와 오류 표시.
import type { BirthError } from "@myungli/saju";
import { readBirth, type BirthReading } from "./birth.ts";

/** 오류마다 오류 줄의 data 속성(문구는 writing `birthErrorInvalid`, `birthErrorNoLunar`, `birthErrorRange`). */
const ERROR_DATASET: Readonly<Record<BirthError, string>> = {
  INVALID_DATE: "invalidDate",
  NO_SUCH_LUNAR_DATE: "noSuchLunarDate",
  OUT_OF_RANGE: "outOfRange",
};

function field<T extends HTMLElement>(root: ParentNode, name: string): T {
  const element = root.querySelector<T>(`[data-birth="${name}"]`);
  if (!element) throw new Error(`생년월일 칸 ${name}이 없음`);
  return element;
}

const isLunar = (root: ParentNode): boolean => root.querySelector<HTMLInputElement>('[data-birth="calendar"]:checked')?.value === "lunar";

function showError(root: ParentNode, error: BirthError | null): void {
  const line = field<HTMLElement>(root, "error");
  line.textContent = error === null ? "" : (line.dataset[ERROR_DATASET[error]] ?? "");
}

/** 칸의 값만 읽습니다. 오류 표시와 초점은 건드리지 않습니다(진행 칸의 생년월일 칸 채움 표시용, design v2.md 4절). */
export function peekBirthFields(root: ParentNode): BirthReading {
  const date = field<HTMLInputElement>(root, "date");
  const time = field<HTMLInputElement>(root, "time");
  const unknown = field<HTMLInputElement>(root, "unknown");
  const leap = field<HTMLInputElement>(root, "leap");
  const calendar = isLunar(root) ? "lunar" : "solar";
  return readBirth({ date: date.value, calendar, isLeapMonth: leap.checked, time: time.value, timeUnknown: unknown.checked });
}

/** 칸의 값을 읽고, 틀린 칸에 오류 표시와 초점을 둡니다. */
export function readBirthFields(root: ParentNode): BirthReading {
  const date = field<HTMLInputElement>(root, "date");
  const time = field<HTMLInputElement>(root, "time");
  const reading = peekBirthFields(root);
  const invalidField = reading.kind === "invalid" ? reading.field : null;
  date.setAttribute("aria-invalid", String(invalidField === "date"));
  time.setAttribute("aria-invalid", String(invalidField === "time"));
  // 시각 칸은 input type=time이라 꼴이 틀릴 일이 거의 없어, 날짜 오류만 문장으로 알립니다.
  showError(root, reading.kind === "invalid" && reading.field === "date" ? reading.error : null);
  if (reading.kind === "invalid") (reading.field === "date" ? date : time).focus();
  return reading;
}

/** "모름"을 고르면 시각 칸을 비우고 막습니다. 음력이면 윤달 체크를 보이고, 고치기 시작하면 오류를 지웁니다. */
export function bindBirthFields(root: ParentNode): void {
  const date = field<HTMLInputElement>(root, "date");
  const time = field<HTMLInputElement>(root, "time");
  const unknown = field<HTMLInputElement>(root, "unknown");
  const leap = field<HTMLInputElement>(root, "leap");
  const leapLabel = field<HTMLElement>(root, "leap-label");
  unknown.addEventListener("change", () => {
    time.disabled = unknown.checked;
    if (unknown.checked) time.value = "";
  });
  const clearError = (): void => {
    date.setAttribute("aria-invalid", "false");
    showError(root, null);
  };
  date.addEventListener("input", clearError);
  leap.addEventListener("change", clearError);
  for (const radio of root.querySelectorAll<HTMLInputElement>('[data-birth="calendar"]')) {
    radio.addEventListener("change", () => {
      leapLabel.hidden = !isLunar(root);
      if (leapLabel.hidden) leap.checked = false;
      clearError();
    });
  }
}
