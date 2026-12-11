// 신년 취미 화면 진행: 시작, 생년월일 장(v1 문항 앞, v2 문항 뒤), 문항(고르면 형광펜 0.3초를 다 긋고 잠깐 쉰 뒤 다음), 결과 대기(약 1초), 결과 주소로.
// 진행 규칙은 quiz-flow.ts(테스트 공용)입니다.
import { weakestElement } from "@myungli/saju";
import { judge, parseFriend } from "@myungli/quiz";
import { testRoutes } from "../config/routes.ts";
import { CLIENT_DATA_ID, type HobbyClientData } from "../tests/new-year-hobby/client-data.ts";
import { birthAt, hobbyModel, rootTestId } from "../tests/new-year-hobby/variants.ts";
import { fillCopy } from "../text/josa.ts";
import { readClientData, resultById, uiText } from "./client-data.ts";
import { bindQuizFlow } from "./quiz-flow.ts";
import { showQuizStats } from "./quiz-stats.ts";
import { saveTabRecord, setSession } from "./session.ts";

/** 형광펜 0.3초 + 다 그은 뒤 쉬는 0.35초. */
const NEXT_QUESTION_MS = 650;
const WAIT_MS = 1000;

export function bindQuiz(root: HTMLElement): void {
  const data = readClientData<HobbyClientData>(CLIENT_DATA_ID);
  const testId = rootTestId(root);
  const model = hobbyModel(testId);
  const { sharedResultPath } = testRoutes(testId);
  const knownIds = new Set(data.results.map((result) => result.id));
  const friend = parseFriend(location.search, knownIds);
  void showQuizStats(root, testId);

  bindQuizFlow(root, {
    birthAt: birthAt(testId),
    nextQuestionMs: NEXT_QUESTION_MS,
    waitMs: WAIT_MS,
    progressText: (n) => fillCopy(uiText(data, "progress"), { n }),
    ...(birthAt(testId) === "last" ? { birthProgressText: uiText(data, "progressBirth") } : {}),
    finish(answers, chart) {
      const lacking = chart ? weakestElement(chart.elements) : null;
      const { resultId } = judge(model, answers, lacking);
      setSession({ testId, answers, chart, resultId });
      saveTabRecord(testId, { resultId, answers });
      const image = root.querySelector<HTMLImageElement>("[data-wait-image]");
      if (image) image.src = resultById(data, resultId).image;
      // 주소창을 복사해 보내도 받은 쪽이 친구가 보낸 결과로 보도록 공유 표시를 붙입니다(메모 3절).
      return sharedResultPath(resultId, friend);
    },
  });
}
