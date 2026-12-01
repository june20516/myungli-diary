// 주소 규칙(메모 3절). 브라우저 스크립트도 쓰므로 Node API를 쓰지 않습니다.
export const TEST_PATH = "/test/new-year-hobby/";
export const resultPath = (resultId: string): string => `${TEST_PATH}result/${resultId}/`;
export const ogPath = (resultId: string): string => `${resultPath(resultId)}og.png`;
