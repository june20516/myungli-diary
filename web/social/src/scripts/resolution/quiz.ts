// 신년 목표 화면 진행: 진행 규칙은 quiz-flow.ts(테스트 공용)이고, 여기서는 B1 쪽지 움직임과 판정을 넘깁니다.
// 고르면 마커 밑줄과 체크, 하트, 나머지 흐림(CSS) → 0.65초 뒤 쪽지가 한 장씩 떼어지고 다음 문항이 날아 들어옴 → 마지막이면 결과 대기 1.9초.
// 생년월일과 사주 값은 세션(페이지 메모리)에만 둡니다. 탭 기록에는 결과 id와 답만, 주소에는 결과 id와 공유 표시만 갑니다.
import { testRoutes } from "../../config/routes.ts";
import { judgeResolution } from "../../tests/new-year-resolution/judge.ts";
import { birthAt, resolutionModel, rootTestId } from "../../tests/new-year-resolution/variants.ts";
import { fillCopy } from "../../text/josa.ts";
import { bindQuizFlow } from "../quiz-flow.ts";
import { showQuizStats } from "../quiz-stats.ts";
import { saveTabRecord, setSession } from "../session.ts";

/** 고른 모습(밑줄 0.42초, 하트)을 보이는 시간(시안 값). */
const NEXT_QUESTION_MS = 650;
/** 쪽지 떼기 움직임 길이(시안 값). */
const PEEL_MS = 520;
/** 쪽지와 선택지를 한 장씩 떼는 간격(초). */
const PEEL_STEP_S = 0.035;
/** 결과 대기(시안 값): 연필 끄적임(1.1초 반복)과 마커 끄적임(1.6초)이 한 번씩 보이는 시간. 움직임 줄이기면 시안처럼 짧게. */
const WAIT_MS = 1900;
const WAIT_REDUCED_MS = 300;

/** 문항이 다시 보일 때 고른 뒤 모습(흐림, 떼어 냄)을 지웁니다. 숨김이 풀리면 붙는 움직임은 CSS가 처음부터 다시 겁니다. */
function resetQuestion(question: HTMLElement): void {
  question.classList.remove("chosen");
  for (const part of question.querySelectorAll<HTMLElement>(".peel")) part.classList.remove("peel");
}

/** 쪽지와 선택지를 차례로 떼어 냅니다. */
function peel(question: HTMLElement): number {
  [...question.querySelectorAll<HTMLElement>(".rq-note, .rq-opt")].forEach((part, order) => {
    part.style.setProperty("--peel-d", `${(order * PEEL_STEP_S).toFixed(3)}s`);
    part.classList.add("peel");
  });
  return PEEL_MS;
}

/** root는 data-test-id(v1 또는 v2)를 단 신년 목표 문항 화면입니다. */
export function bindResolutionQuiz(root: HTMLElement): void {
  const testId = rootTestId(root);
  const model = resolutionModel(testId);
  const { sharedResultPath } = testRoutes(testId);
  const progressLine = root.querySelector<HTMLElement>("[data-q-progress]");
  const template = progressLine?.dataset.template;
  if (template === undefined) throw new Error("진행 줄 문구가 없음");
  const birthProgressText = progressLine?.dataset.birthText;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  void showQuizStats(root, testId);

  bindQuizFlow(root, {
    birthAt: birthAt(testId),
    nextQuestionMs: NEXT_QUESTION_MS,
    waitMs: reduceMotion ? WAIT_REDUCED_MS : WAIT_MS,
    progressText: (n) => fillCopy(template, { n }),
    ...(birthProgressText === undefined ? {} : { birthProgressText }),
    entered: resetQuestion,
    chose: (question) => question.classList.add("chosen"),
    leave: (question) => (reduceMotion ? 0 : peel(question)),
    finish(answers, chart) {
      const { resultId } = judgeResolution(answers, chart, model);
      setSession({ testId, answers, chart, resultId });
      saveTabRecord(testId, { resultId, answers });
      return sharedResultPath(resultId);
    },
  });
}
