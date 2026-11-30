// BirthFields.astro 칸의 값 읽기와 오류 표시.
import { readBirth, type BirthReading } from "./birth.ts";

function field<T extends HTMLElement>(root: ParentNode, name: string): T {
  const element = root.querySelector<T>(`[data-birth="${name}"]`);
  if (!element) throw new Error(`생년월일 칸 ${name}이 없음`);
  return element;
}

export function readBirthFields(root: ParentNode): BirthReading {
  const date = field<HTMLInputElement>(root, "date");
  const time = field<HTMLInputElement>(root, "time");
  const unknown = field<HTMLInputElement>(root, "unknown");
  const calendar = root.querySelector<HTMLInputElement>('[data-birth="calendar"]:checked')?.value === "lunar" ? "lunar" : "solar";
  const reading = readBirth({ date: date.value, calendar, isLeapMonth: false, time: time.value, timeUnknown: unknown.checked });
  date.setAttribute("aria-invalid", String(reading.kind === "invalid" && reading.field === "date"));
  time.setAttribute("aria-invalid", String(reading.kind === "invalid" && reading.field === "time"));
  if (reading.kind === "invalid") (reading.field === "date" ? date : time).focus();
  return reading;
}

/** "모름"을 고르면 시각 칸을 비우고 막습니다. */
export function bindBirthFields(root: ParentNode): void {
  const time = field<HTMLInputElement>(root, "time");
  const unknown = field<HTMLInputElement>(root, "unknown");
  unknown.addEventListener("change", () => {
    time.disabled = unknown.checked;
    if (unknown.checked) time.value = "";
  });
}
