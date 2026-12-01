// 페이지에 실린 브라우저 데이터 읽기.
import { CLIENT_DATA_ID, type ClientResult, type HobbyClientData } from "../tests/new-year-hobby/client-data.ts";

export function readClientData(): HobbyClientData {
  const text = document.getElementById(CLIENT_DATA_ID)?.textContent;
  if (!text) throw new Error("페이지 데이터가 없음");
  return JSON.parse(text) as HobbyClientData;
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
