// 테스트 화면 진행(테스트 공용): 시작, 생년월일 장, 문항, 결과 대기, 결과 주소로.
// 생년월일 장은 v1은 문항 앞(first), v2는 마지막 문항 뒤 결과 앞(last, AQ2 F1)입니다.
// 진행 칸으로 답한 문항과 다음 안 한 문항 사이를 옮겨 다닙니다. 움직임과 판정은 테스트마다 넘깁니다.
// 진행 칸은 v1 문항 화면에 하나, v2는 문항 화면과 생년월일 장에 같은 줄이 하나씩 있어 모든 사본을 함께 바꿉니다(design v2.md 4절).
import { navigate } from "astro:transitions/client";
import type { Chart } from "@myungli/saju";
import type { BirthAt } from "../tests/types.ts";
import { bindBirthFields, peekBirthFields, readBirthFields } from "./birth-fields.ts";

type View = "start" | "about" | "q" | "wait";

export interface QuizFlowOptions {
  /** 생년월일 장의 자리. */
  readonly birthAt: BirthAt;
  /** 선택지를 고른 뒤 다음 문항으로 넘어가기까지(ms). */
  readonly nextQuestionMs: number;
  /** 결과 대기 화면을 보이는 시간(ms). */
  readonly waitMs: number;
  /** 진행 줄 글. n은 1부터. */
  readonly progressText: (n: number) => string;
  /** 생년월일 장이 마지막(v2)일 때 그 장에서의 진행 글(writing `progressBirth`). */
  readonly birthProgressText?: string;
  /** 문항을 보인 직후(움직임을 다시 걸 때). */
  readonly entered?: (question: HTMLElement) => void;
  /** 선택지를 고른 직후(aria-checked는 이미 바뀐 뒤). */
  readonly chose?: (question: HTMLElement) => void;
  /** 다음 문항으로 넘어가기 전 지금 문항을 떼어 내는 움직임. 그 길이(ms)를 돌려줍니다. */
  readonly leave?: (question: HTMLElement) => number;
  /** 다 답하면 판정해 세션과 탭 기록을 남기고, 옮겨 갈 결과 주소를 돌려줍니다. 그 뒤 결과 대기 화면이 보입니다. */
  readonly finish: (answers: readonly number[], chart: Chart | null) => string;
}

/** 생년월일로 돌아갔다 오면 답은 그대로 두고 아직 안 한 첫 문항으로(모두 답했으면 마지막 문항, design V141). */
export const firstUnanswered = (answered: number, total: number): number => Math.min(answered, total - 1);

/** 답한 문항과 그다음 안 한 문항까지만 갈 수 있습니다. v2 맨 뒤 생년월일 칸(index = 문항 수)은 다 답했을 때 갈 수 있습니다. */
export const canJumpTo = (index: number, answered: number): boolean => index <= answered;

/** 진행 칸의 지금 위치: 문항 번호(0부터) 또는 생년월일 장. */
type Position = number | "about";

/** 선택지 화살표 이동 칸 수. 고르기는 Space, Enter(누르면 다음 문항으로 넘어가므로 화살표는 초점만 옮김). */
const ARROW_STEP: Readonly<Record<string, number>> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

/** 화살표, Home, End로 옮겨 갈 선택지 번호(끝에서 처음으로 돌아감). 다른 키면 null. */
export function rovingTarget(key: string, current: number, count: number): number | null {
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  const step = ARROW_STEP[key];
  return step === undefined ? null : (current + step + count) % count;
}

/** 한 문항의 선택지 중 하나만 Tab으로 들어가게 합니다(고른 것, 없으면 첫째). */
function syncRoving(question: HTMLElement): void {
  const options = [...question.querySelectorAll<HTMLElement>("[data-option]")];
  const checked = options.find((option) => option.getAttribute("aria-checked") === "true") ?? options[0];
  for (const option of options) option.tabIndex = option === checked ? 0 : -1;
}

export function bindQuizFlow(root: HTMLElement, options: QuizFlowOptions): void {
  const views = [...root.querySelectorAll<HTMLElement>("[data-view]")];
  const questions = [...root.querySelectorAll<HTMLElement>("[data-question]")];
  const progress = [...root.querySelectorAll<HTMLButtonElement>("[data-q-jump]")];
  const progressTexts = [...root.querySelectorAll<HTMLElement>("[data-q-progress]")];
  const birthDots = [...root.querySelectorAll<HTMLButtonElement>("[data-q-about]")];
  const birth = root.querySelector<HTMLElement>("[data-view='about'] [data-birth-fields]");
  const birthLast = options.birthAt === "last";
  if (!birth || progressTexts.length === 0) throw new Error("테스트 화면 구조가 다름");
  if (birthLast && options.birthProgressText === undefined) throw new Error("생년월일 장 진행 글이 없음");
  bindBirthFields(birth);

  const answers: number[] = [];
  let chart: Chart | null = null;
  let index = 0;
  let advancing = false;
  let pending: number | undefined;

  /** 생년월일 칸 채움: 판정에 쓸 생년월일이 있거나, v2 생년월일 장 칸에 맞는 날짜가 있음(빈 칸, 틀린 날짜는 안 함). */
  const birthFilled = (): boolean => chart !== null || (birthLast && peekBirthFields(birth).kind === "ok");

  /** 진행 칸의 모든 사본을 지금 위치와 답에 맞춥니다. */
  const renderProgress = (current: Position): void => {
    for (const box of progress) {
      const boxIndex = Number(box.dataset.qJump);
      box.classList.toggle("done", answers[boxIndex] !== undefined);
      box.disabled = !canJumpTo(boxIndex, answers.length);
      if (boxIndex === current) box.setAttribute("aria-current", "step");
      else box.removeAttribute("aria-current");
    }
    for (const dot of birthDots) {
      dot.classList.toggle("done", birthFilled());
      // v1 맨 앞 동그라미는 늘 누를 수 있고, v2 맨 뒤 칸은 다 답했을 때만(문항 칸 규칙을 13칸으로 늘림).
      if (birthLast) dot.disabled = !canJumpTo(questions.length, answers.length);
      if (current === "about") dot.setAttribute("aria-current", "step");
      else dot.removeAttribute("aria-current");
    }
    const text = current === "about" ? (options.birthProgressText ?? "") : options.progressText(current + 1);
    for (const line of progressTexts) line.textContent = text;
  };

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
      syncRoving(question);
    });
    renderProgress(index);
    show("q");
    const question = questions[index];
    if (!question) return;
    options.entered?.(question);
    // 새 문항 제목으로 초점을 옮겨 화면 읽기 도구가 읽게 합니다(제목은 초점 테두리 없음).
    question.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
  };

  const finish = (): void => {
    const path = options.finish(answers, chart);
    show("wait");
    // ClientRouter 이동이 실패하면 일반 페이지 이동으로 결과 주소에 닿게 합니다(생년월일은 메모리라 잃지만 탭 기록으로 내 결과는 보임).
    pending = window.setTimeout(() => {
      navigate(path).catch(() => window.location.assign(path));
    }, options.waitMs);
  };

  /** 생년월일 장: v2는 진행 칸의 지금 위치가 생년월일 칸입니다. */
  const showAbout = (): void => {
    if (birthLast) renderProgress("about");
    show("about");
  };

  const advance = (): void => {
    if (index + 1 < questions.length) showQuestion(index + 1);
    else if (birthLast) showAbout();
    else finish();
  };

  /** 생년월일 장에서 고른 뒤: 처음 자리면 문항으로, 마지막 자리면 결과로. */
  const afterBirth = (): void => {
    if (birthLast) finish();
    else showQuestion(firstUnanswered(answers.length, questions.length));
  };

  root.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const go = target?.closest<HTMLElement>("[data-go]")?.dataset.go;
    if (go === "start") {
      show(go);
      return;
    }
    if (go === "about") {
      showAbout();
      return;
    }
    if (go === "q") {
      showQuestion(firstUnanswered(answers.length, questions.length));
      return;
    }
    if (target?.closest("[data-about-next]")) {
      const reading = readBirthFields(birth);
      if (reading.kind === "invalid") return;
      chart = reading.kind === "ok" ? reading.chart : null;
      afterBirth();
      return;
    }
    if (target?.closest("[data-about-skip]")) {
      chart = null;
      afterBirth();
      return;
    }
    const birthDot = target?.closest<HTMLButtonElement>("[data-q-about]");
    if (birthDot && !birthDot.disabled) {
      showAbout();
      return;
    }
    const jump = target?.closest<HTMLButtonElement>("[data-q-jump]");
    if (jump && !jump.disabled) {
      showQuestion(Number(jump.dataset.qJump));
      return;
    }
    const option = target?.closest<HTMLElement>("[data-option]");
    const question = questions[index];
    if (option && question && !advancing) {
      advancing = true;
      answers[index] = Number(option.dataset.option);
      for (const sibling of question.querySelectorAll<HTMLElement>("[data-option]")) {
        sibling.setAttribute("aria-checked", String(sibling === option));
      }
      syncRoving(question);
      options.chose?.(question);
      pending = window.setTimeout(() => {
        const leaveMs = options.leave?.(question) ?? 0;
        if (leaveMs === 0) advance();
        else pending = window.setTimeout(advance, leaveMs);
      }, options.nextQuestionMs);
    }
  });

  // v2 생년월일 장에서 날짜를 맞게 넣거나 지우면 진행 칸의 생년월일 칸 채움을 바로 바꿉니다.
  const refreshBirthDots = (): void => {
    for (const dot of birthDots) dot.classList.toggle("done", birthFilled());
  };
  birth.addEventListener("input", refreshBirthDots);
  birth.addEventListener("change", refreshBirthDots);

  root.addEventListener("keydown", (event) => {
    // Alt+← 뒤로 가기 같은 브라우저와 보조 기술 단축키는 그대로 둡니다.
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const option = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-option]") : null;
    const group = option?.parentElement;
    if (!option || !group) return;
    const options = [...group.querySelectorAll<HTMLElement>("[data-option]")];
    const next = rovingTarget(event.key, options.indexOf(option), options.length);
    const target = next === null ? undefined : options[next];
    if (!target) return;
    event.preventDefault();
    option.tabIndex = -1;
    target.tabIndex = 0;
    target.focus();
  });

  show("start");
}
