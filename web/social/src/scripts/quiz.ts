// 테스트 화면 진행: 시작, 먼저 나에 대해, 문항(고르면 형광펜 0.3초 뒤 0.32초에 다음), 결과 대기(약 1초), 결과 주소로.
import { navigate } from "astro:transitions/client";
import { weakestElement, type Chart } from "@myungli/saju";
import { judge, parseFriend, FRIEND_PARAM } from "@myungli/self-test";
import { resultPath } from "../config/routes.ts";
import { MODEL } from "../tests/new-year-hobby/model.ts";
import { fill } from "../text/fill.ts";
import { bindBirthFields, readBirthFields } from "./birth-fields.ts";
import { readClientData, resultById, uiText } from "./client-data.ts";
import { saveTabRecord, setSession } from "./session.ts";

const NEXT_QUESTION_MS = 320;
const WAIT_MS = 1000;

type View = "start" | "about" | "q" | "wait";

export function bindQuiz(root: HTMLElement): void {
  const data = readClientData();
  const knownIds = new Set(data.results.map((result) => result.id));
  const friend = parseFriend(location.search, knownIds);
  const views = [...root.querySelectorAll<HTMLElement>("[data-view]")];
  const questions = [...root.querySelectorAll<HTMLElement>("[data-question]")];
  const progress = [...root.querySelectorAll<HTMLElement>(".qprog i")];
  const progressText = root.querySelector<HTMLElement>("[data-q-progress]");
  const birth = root.querySelector<HTMLElement>("[data-view='about'] [data-birth-fields]");
  if (!birth || !progressText) throw new Error("테스트 화면 구조가 다름");
  bindBirthFields(birth);

  const answers: number[] = [];
  let chart: Chart | null = null;
  let index = 0;
  let advancing = false;

  const show = (view: View): void => {
    for (const element of views) element.hidden = element.dataset.view !== view;
    window.scrollTo(0, 0);
  };

  const showQuestion = (next: number): void => {
    index = next;
    advancing = false;
    questions.forEach((question, questionIndex) => {
      question.hidden = questionIndex !== index;
      for (const option of question.querySelectorAll<HTMLElement>("[data-option]")) {
        option.setAttribute("aria-pressed", String(answers[questionIndex] === Number(option.dataset.option)));
      }
    });
    progress.forEach((box, boxIndex) => box.classList.toggle("on", boxIndex <= index));
    progressText.textContent = fill(uiText(data, "progress"), { n: index + 1 });
    show("q");
    questions[index]?.querySelector<HTMLElement>("[data-option]")?.focus({ preventScroll: true });
  };

  const finish = (): void => {
    const lacking = chart ? weakestElement(chart.elements) : null;
    const { resultId } = judge(MODEL, answers, lacking);
    setSession({ answers, chart, resultId });
    saveTabRecord({ resultId, answers });
    const image = root.querySelector<HTMLImageElement>("[data-wait-image]");
    if (image) image.src = resultById(data, resultId).image;
    show("wait");
    const query = friend ? `?${FRIEND_PARAM}=${encodeURIComponent(friend)}` : "";
    window.setTimeout(() => void navigate(`${resultPath(resultId)}${query}`), WAIT_MS);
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
      showQuestion(0);
      return;
    }
    if (target?.closest("[data-about-skip]")) {
      chart = null;
      showQuestion(0);
      return;
    }
    if (target?.closest("[data-q-back]")) {
      if (index === 0) show("about");
      else showQuestion(index - 1);
      return;
    }
    const option = target?.closest<HTMLElement>("[data-option]");
    if (option && !advancing) {
      advancing = true;
      answers[index] = Number(option.dataset.option);
      for (const sibling of questions[index]?.querySelectorAll<HTMLElement>("[data-option]") ?? []) {
        sibling.setAttribute("aria-pressed", String(sibling === option));
      }
      window.setTimeout(() => {
        if (index + 1 < questions.length) showQuestion(index + 1);
        else finish();
      }, NEXT_QUESTION_MS);
    }
  });

  show("start");
}
