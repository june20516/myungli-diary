// 테스트 화면 진행: 시작, 먼저 나에 대해, 문항(고르면 형광펜 0.3초를 다 긋고 잠깐 쉰 뒤 다음), 결과 대기(약 1초), 결과 주소로.
// 진행 칸으로 답한 문항과 다음 안 한 문항 사이를 옮겨 다닙니다.
import { navigate } from "astro:transitions/client";
import { weakestElement, type Chart } from "@myungli/saju";
import { judge, parseFriend } from "@myungli/self-test";
import { testRoutes } from "../config/routes.ts";
import { CLIENT_DATA_ID, TEST_ID, type HobbyClientData } from "../tests/new-year-hobby/client-data.ts";
import { MODEL } from "../tests/new-year-hobby/model.ts";
import { fillCopy } from "../text/josa.ts";
import { bindBirthFields, readBirthFields } from "./birth-fields.ts";
import { readClientData, resultById, uiText } from "./client-data.ts";
import { saveTabRecord, setSession } from "./session.ts";

const { sharedResultPath } = testRoutes(TEST_ID);

/** 형광펜 0.3초 + 다 그은 뒤 쉬는 0.35초. */
const NEXT_QUESTION_MS = 650;
const WAIT_MS = 1000;

type View = "start" | "about" | "q" | "wait";

export function bindQuiz(root: HTMLElement): void {
  const data = readClientData<HobbyClientData>(CLIENT_DATA_ID);
  const knownIds = new Set(data.results.map((result) => result.id));
  const friend = parseFriend(location.search, knownIds);
  const views = [...root.querySelectorAll<HTMLElement>("[data-view]")];
  const questions = [...root.querySelectorAll<HTMLElement>("[data-question]")];
  const progress = [...root.querySelectorAll<HTMLButtonElement>("[data-q-jump]")];
  const progressText = root.querySelector<HTMLElement>("[data-q-progress]");
  const aboutDot = root.querySelector<HTMLElement>("[data-q-about]");
  const birth = root.querySelector<HTMLElement>("[data-view='about'] [data-birth-fields]");
  if (!birth || !progressText || !aboutDot) throw new Error("테스트 화면 구조가 다름");
  bindBirthFields(birth);

  const answers: number[] = [];
  let chart: Chart | null = null;
  let index = 0;
  let advancing = false;
  let pending: number | undefined;

  /** 화면을 바꾸고, 기다리던 자동 진행을 취소하고, 그 화면 제목으로 초점을 옮깁니다. */
  const show = (view: View): void => {
    window.clearTimeout(pending);
    for (const element of views) element.hidden = element.dataset.view !== view;
    window.scrollTo(0, 0);
    if (view !== "q") views.find((element) => element.dataset.view === view)?.querySelector<HTMLElement>("[data-focus]")?.focus({ preventScroll: true });
  };

  const showQuestion = (next: number): void => {
    index = next;
    advancing = false;
    questions.forEach((question, questionIndex) => {
      question.hidden = questionIndex !== index;
      for (const option of question.querySelectorAll<HTMLElement>("[data-option]")) {
        option.setAttribute("aria-checked", String(answers[questionIndex] === Number(option.dataset.option)));
      }
    });
    aboutDot.classList.toggle("done", chart !== null);
    progress.forEach((box, boxIndex) => {
      box.classList.toggle("done", answers[boxIndex] !== undefined);
      // 답한 문항과 그다음 안 한 문항까지만 갈 수 있습니다.
      box.disabled = boxIndex > answers.length;
      if (boxIndex === index) box.setAttribute("aria-current", "step");
      else box.removeAttribute("aria-current");
    });
    progressText.textContent = fillCopy(uiText(data, "progress"), { n: index + 1 });
    show("q");
    // 새 문항 제목으로 초점을 옮겨 화면 읽기 도구가 읽게 합니다(제목은 초점 테두리 없음).
    questions[index]?.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
  };

  /** 문항에서 생년월일로 돌아갔다 오면 답은 그대로 두고 아직 안 한 첫 문항으로(모두 답했으면 마지막 문항, design V141). */
  const firstUnanswered = (): number => Math.min(answers.length, questions.length - 1);

  const finish = (): void => {
    const lacking = chart ? weakestElement(chart.elements) : null;
    const { resultId } = judge(MODEL, answers, lacking);
    setSession({ answers, chart, resultId });
    saveTabRecord(TEST_ID, { resultId, answers });
    const image = root.querySelector<HTMLImageElement>("[data-wait-image]");
    if (image) image.src = resultById(data, resultId).image;
    show("wait");
    // 주소창을 복사해 보내도 받은 쪽이 친구가 보낸 결과로 보도록 공유 표시를 붙입니다(메모 3절).
    pending = window.setTimeout(() => void navigate(sharedResultPath(resultId, friend)), WAIT_MS);
  };

  root.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const go = target?.closest<HTMLElement>("[data-go]")?.dataset.go;
    if (go === "start" || go === "about") {
      show(go);
      return;
    }
    if (target?.closest("[data-about-next]")) {
      const reading = readBirthFields(birth);
      if (reading.kind === "invalid") return;
      chart = reading.kind === "ok" ? reading.chart : null;
      showQuestion(firstUnanswered());
      return;
    }
    if (target?.closest("[data-about-skip]")) {
      chart = null;
      showQuestion(firstUnanswered());
      return;
    }
    if (target?.closest("[data-q-about]")) {
      show("about");
      return;
    }
    const jump = target?.closest<HTMLButtonElement>("[data-q-jump]");
    if (jump && !jump.disabled) {
      showQuestion(Number(jump.dataset.qJump));
      return;
    }
    const option = target?.closest<HTMLElement>("[data-option]");
    if (option && !advancing) {
      advancing = true;
      answers[index] = Number(option.dataset.option);
      for (const sibling of questions[index]?.querySelectorAll<HTMLElement>("[data-option]") ?? []) {
        sibling.setAttribute("aria-checked", String(sibling === option));
      }
      pending = window.setTimeout(() => {
        if (index + 1 < questions.length) showQuestion(index + 1);
        else finish();
      }, NEXT_QUESTION_MS);
    }
  });

  show("start");
}
