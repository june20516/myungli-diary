// 페이지에 실린 브라우저 데이터 읽기.
import type { ClientResult, HobbyClientData } from "../tests/new-year-hobby/client-data.ts";

/** 빌드가 `<script type="application/json" id=...>`로 실은 데이터를 읽습니다. */
export function readClientData<T>(elementId: string): T {
  const text = document.getElementById(elementId)?.textContent;
  if (!text) throw new Error("페이지 데이터가 없음");
  return JSON.parse(text) as T;
}

export function resultById(data: HobbyClientData, id: string): ClientResult {
  const result = data.results.find((entry) => entry.id === id);
  if (!result) throw new Error(`모르는 결과 ${id}`);
  return result;
}

export function uiText(data: HobbyClientData, key: string): string {
  const text = data.ui[key];
  if (text === undefined) throw new Error(`writing ui.${key}가 없음`);
  return text;
}
