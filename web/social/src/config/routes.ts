// 주소 규칙(메모 3절). 브라우저 스크립트도 쓰므로 Node API를 쓰지 않습니다.
import { FRIEND_PARAM } from "@myungli/quiz";

/**
 * 공유 표시(메모 3절, D144 ② 추적 값). 링크 보내기와 "친구야 같이할래?"가 보내는 주소, 테스트를 마쳐 가는 내 결과 주소에 붙여
 * 주소창을 복사해 보내도 따라가게 합니다. 결과지 안의 다른 결과 링크에는 붙이지 않습니다.
 */
export const SHARE_PARAM = "from";
export const SHARE_VALUE = "share";

export const hasShareMark = (search: string): boolean => new URLSearchParams(search).get(SHARE_PARAM) === SHARE_VALUE;

export interface TestRoutes {
  readonly testPath: string;
  readonly resultPath: (resultId: string) => string;
  readonly ogPath: (resultId: string) => string;
  /** 공유 표시를 붙인 결과 주소. 친구 링크로 시작해 마쳤으면 친구 결과 id도 붙입니다. */
  readonly sharedResultPath: (resultId: string, friendId?: string | null) => string;
  /** 테스트 시작 주소. 친구가 보낸 결과에서 시작하면 그 결과 id를 친구로 붙입니다. */
  readonly startPath: (friendId?: string | null) => string;
}

/**
 * 사이트 뿌리를 담는 전역 이름. artifact로 게시한 문장 검토 도구(#1622)는 `/_f/<게시 버전>/` 아래에서 열려,
 * 빌드 뒤 처리(scripts/review-artifact.ts)가 페이지마다 이 전역에 뿌리 경로를 둡니다. staging과 prod 페이지에는 없어 `/`입니다.
 */
export const SITE_ROOT_GLOBAL = "__MYUNGLI_SITE_ROOT__";

/** 사이트 뿌리 경로(`/`로 시작하고 끝남). 전역 값이 그 모양이 아니면 `/`. */
export function siteRoot(scope: object = globalThis): string {
  const value: unknown = (scope as Record<string, unknown>)[SITE_ROOT_GLOBAL];
  return typeof value === "string" && value.startsWith("/") && value.endsWith("/") ? value : "/";
}

/** 테스트 id로 그 테스트의 주소들을 만듭니다. */
export function testRoutes(testId: string, root: string = siteRoot()): TestRoutes {
  const testPath = `${root}test/${testId}/`;
  const resultPath = (resultId: string): string => `${testPath}result/${resultId}/`;
  return {
    testPath,
    resultPath,
    ogPath: (resultId) => `${resultPath(resultId)}og.png`,
    sharedResultPath(resultId, friendId = null) {
      const query = new URLSearchParams();
      if (friendId !== null) query.set(FRIEND_PARAM, friendId);
      query.set(SHARE_PARAM, SHARE_VALUE);
      return `${resultPath(resultId)}?${query.toString()}`;
    },
    startPath: (friendId = null) => (friendId === null ? testPath : `${testPath}?${new URLSearchParams({ [FRIEND_PARAM]: friendId }).toString()}`),
  };
}
