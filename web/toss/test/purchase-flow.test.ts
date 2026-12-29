import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createFakeServer } from "../src/api/fake.ts";
import type { ReportSummary } from "../src/api/port.ts";
import type { Birth } from "../src/birth/types.ts";
import { readDraft } from "../src/purchase/draft.ts";
import { resumePurchase, startReport } from "../src/purchase/flow.ts";
import { isSameBirth, sameBirthReports } from "../src/purchase/same-birth.ts";
import { createFakeToss, memoryState, type Scenario } from "../src/toss/fake.ts";

const BIRTH: Birth = { calendar: "solar", date: { year: 1990, month: 5, day: 15 }, isLeapMonth: false, time: { status: "known", value: "14:30" }, gender: "female", timezone: "Asia/Seoul", place: { status: "not_asked" } };
const INPUT = { sku: "sku", name: "가람", birth: BIRTH };

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

function setup(first: Scenario = "success") {
  let scenario = first;
  const state = memoryState();
  const api = createFakeServer();
  /** 앱을 새로 엶: 토스 서버와 기기 저장소, 우리 server의 기록만 남음 */
  const open = () => {
    const toss = createFakeToss({ scenario: () => scenario, state });
    return { toss, api, purchase: vi.spyOn(toss, "purchase") };
  };
  return { ...open(), open, choose: (next: Scenario) => { scenario = next; } };
}

/** 다시 하기의 기다림을 넘깁니다. */
async function run(deps: Parameters<typeof startReport>[0], input = INPUT) {
  const result = startReport(deps, input);
  await vi.advanceTimersByTimeAsync(60_000);
  return result;
}

test("결제하고 리포트를 만들고 저장한 입력을 지움", async () => {
  const app = setup();
  const saved = vi.spyOn(app.toss.storage, "set");
  expect(await run(app)).toMatchObject({ kind: "report", report: { name: "가람", birth: BIRTH } });
  expect(saved.mock.invocationCallOrder[0]).toBeLessThan(app.purchase.mock.invocationCallOrder[0] ?? 0);
  expect(await readDraft(app.toss)).toBeNull();
});

test("오래된 토스 앱이면 결제하지 않고 업데이트 안내", async () => {
  const app = setup("old-app");
  expect(await run(app)).toEqual({ kind: "update-app" });
  expect(app.purchase).not.toHaveBeenCalled();
});

test.each(["success", "old-app"] as const)("쓰지 않은 티켓이 있으면 결제하지 않음(%s)", async (scenario) => {
  const app = setup(scenario);
  await app.api.confirmOrder("before", new AbortController().signal);
  expect(await run(app)).toMatchObject({ kind: "report" });
  expect(app.purchase).not.toHaveBeenCalled();
});

test.each([
  ["canceled", { kind: "canceled" }, false],
  ["unsupported-environment", { kind: "failed", reason: "unsupported-environment" }, false],
  ["pending", { kind: "failed", reason: "pending" }, true],
  ["store-verification", { kind: "failed", reason: "store-verification" }, true],
  ["unknown", { kind: "failed", reason: "unknown" }, true],
] as const)("%s: 결과와 입력 남기기", async (scenario, expected, kept) => {
  const app = setup(scenario);
  expect(await run(app)).toEqual(expected);
  expect((await readDraft(app.toss)) !== null).toBe(kept);
});

test("지급되지 않았다고 하면 바로 이어 주기를 해 리포트까지 감", async () => {
  const app = setup("not-granted");
  expect(await run(app)).toMatchObject({ kind: "report" });
  expect(app.purchase).toHaveBeenCalledTimes(1);
});

test("server가 계속 답하지 않으면 나중에 이어지고, 다시 눌러도 새로 결제하지 않음", async () => {
  const app = setup();
  const confirm = vi.spyOn(app.api, "confirmOrder").mockResolvedValue("retry");
  expect(await run(app)).toEqual({ kind: "resume-later" });
  expect(await run(app)).toEqual({ kind: "resume-later" });
  confirm.mockRestore();
  expect(await run(app)).toMatchObject({ kind: "report" });
  expect(app.purchase).toHaveBeenCalledTimes(1);
});

test("토스의 덜 끝난 목록에 결제되지 않은 주문이 남아 있어도 새로 살 수 있음", async () => {
  const app = setup();
  vi.spyOn(app.toss, "pendingOrders").mockResolvedValue([{ orderId: "stuck", sku: "sku" }]);
  const confirm = app.api.confirmOrder;
  vi.spyOn(app.api, "confirmOrder").mockImplementation((id, signal) => (id === "stuck" ? Promise.resolve("not-found") : confirm(id, signal)));
  expect(await run(app)).toMatchObject({ kind: "report" });
  expect(app.purchase).toHaveBeenCalledTimes(1);
});

test("모르는 오류인데 덜 끝난 주문이 있으면 결제된 것으로 봄", async () => {
  const app = setup();
  app.purchase.mockImplementation(() => {
    vi.spyOn(app.toss, "pendingOrders").mockResolvedValue([{ orderId: "paid", sku: "sku" }]);
    return Promise.reject(new Error("끊김"));
  });
  expect(await run(app)).toMatchObject({ kind: "report" });
});

test("끝나기 전에 다시 불러도 주문은 하나", async () => {
  const app = setup();
  const results = await Promise.all([run(app), run(app)]);
  expect(results[0]).toBe(results[1]);
  expect(app.purchase).toHaveBeenCalledTimes(1);
});

test.each(["before", "after"] as const)("리포트 만들기가 끊겨도(%s) 다시 하면 결제 한 번, 리포트 한 편", async (breaks) => {
  const app = setup();
  app.api.createBreaks = breaks;
  expect(await run(app)).toEqual({ kind: "resume-later" });
  app.api.createBreaks = null;
  const reopened = app.open();
  expect(await run(reopened)).toMatchObject({ kind: "report" });
  expect(app.api.made).toHaveLength(1);
  expect(reopened.purchase).not.toHaveBeenCalled();
  expect(await readDraft(reopened.toss)).toBeNull();
});

test("답을 잃은 티켓이 환불됐으면 새로 살 수 있음", async () => {
  const app = setup();
  app.api.createBreaks = "before";
  await run(app);
  app.api.createBreaks = null;
  app.api.tickets.length = 0;
  expect(await run(app)).toMatchObject({ kind: "report" });
  expect(app.purchase).toHaveBeenCalledTimes(2);
});

test("server가 받지 않는 사주 정보면 결제하지 않음", async () => {
  const app = setup();
  app.api.rejects = "birth.too_young";
  expect(await run(app)).toEqual({ kind: "rejected", code: "birth.too_young" });
  expect(app.purchase).not.toHaveBeenCalled();
});

test("산 뒤에 다시 넣은 사주 정보를 server가 받지 않아도 티켓이 남아, 고치면 만들어짐", async () => {
  const app = setup("old-app");
  await app.api.confirmOrder("before", new AbortController().signal);
  app.api.rejects = "birth.invalid";
  expect(await run(app)).toEqual({ kind: "rejected", code: "birth.invalid" });
  app.api.rejects = null;
  expect(await run(app)).toMatchObject({ kind: "report" });
});

test("결제 전에 끊기면 던지고 결제하지 않음", async () => {
  const app = setup();
  vi.spyOn(app.api, "unusedTickets").mockRejectedValue(new Error("끊김"));
  await expect(startReport(app, INPUT)).rejects.toThrow("끊김");
  expect(app.purchase).not.toHaveBeenCalled();
});

test.each(["closed-before-grant", "closed-after-grant"] as const)("%s: 다시 열면 결제 한 번, 리포트 한 편으로 끝남", async (scenario) => {
  const app = setup(scenario);
  void startReport(app, INPUT);
  await vi.advanceTimersByTimeAsync(60_000);
  app.choose("success");
  const reopened = app.open();
  expect((await readDraft(reopened.toss))?.person).toEqual({ name: "가람", birth: BIRTH });
  expect(await run(reopened)).toMatchObject({ kind: "report" });
  expect(app.api.tickets).toHaveLength(1);
  expect(app.api.made).toHaveLength(1);
  expect(reopened.purchase).not.toHaveBeenCalled();
  expect(await reopened.toss.pendingOrders()).toEqual([]);
});

test("저장된 입력이 없어도 티켓은 남아 새 입력으로 만듦", async () => {
  const app = setup("closed-after-grant");
  void startReport(app, INPUT);
  await vi.advanceTimersByTimeAsync(60_000);
  await app.toss.storage.remove("report-draft");
  const reopened = app.open();
  expect(await run(reopened, { ...INPUT, name: "나래" })).toMatchObject({ kind: "report", report: { name: "나래" } });
  expect(reopened.purchase).not.toHaveBeenCalled();
});

test("같은 사주 찾기: 이름은 보지 않고, 환불된 것은 뺌", () => {
  const report = (number: string, change: Partial<ReportSummary>): ReportSummary => ({ number, name: "가람", birth: BIRTH, status: "ready", createdAt: "", ...change });
  const found = sameBirthReports([
    report("같음", { name: "나래" }),
    report("환불", { status: "refunded" }),
    report("시간 모름", { birth: { ...BIRTH, time: { status: "unknown" } } }),
    report("음력", { birth: { ...BIRTH, calendar: "lunar" } }),
    report("도시", { birth: { ...BIRTH, place: { status: "city", cityId: "seoul" } } }),
  ], { birth: BIRTH });
  expect(found.map(({ number }) => number)).toEqual(["같음"]);
  const midnight: Birth = { ...BIRTH, time: { status: "known", value: "00:00" } };
  expect(sameBirthReports([report("시간 모름", { birth: { ...BIRTH, time: { status: "unknown" } } })], { birth: midnight })).toEqual([]);
});

test("같은 사주 찾기: 양력 생일이 같으면 음력으로 넣었어도 같고, 한쪽이라도 모르면 넣은 날짜로", () => {
  const lunar: Birth = { ...BIRTH, calendar: "lunar", date: { year: 1990, month: 5, day: 15 }, isLeapMonth: true };
  const solar: Birth = { ...BIRTH, calendar: "solar", date: { year: 1990, month: 7, day: 7 }, isLeapMonth: false };
  const solarBirthDate = "1990-07-07";
  expect(isSameBirth({ birth: lunar, solarBirthDate }, { birth: solar, solarBirthDate })).toBe(true);
  expect(isSameBirth({ birth: lunar, solarBirthDate }, { birth: lunar, solarBirthDate: "1990-06-07" })).toBe(false);
  expect(isSameBirth({ birth: lunar, solarBirthDate }, { birth: { ...solar, gender: "male" }, solarBirthDate })).toBe(false);
  expect(isSameBirth({ birth: lunar, solarBirthDate }, { birth: solar })).toBe(false);
  expect(isSameBirth({ birth: lunar, solarBirthDate }, { birth: lunar })).toBe(true);
});

test("다시 확인하기: 저장된 입력으로 이어 만들고, 결제하지 않음", async () => {
  const app = setup("closed-before-grant");
  void startReport(app, INPUT);
  await vi.advanceTimersByTimeAsync(60_000);
  const reopened = app.open();
  expect(await resumePurchase(reopened)).toMatchObject({ kind: "report", report: { name: "가람" } });
  expect(await resumePurchase(reopened)).toEqual({ kind: "nothing-paid" });
  expect(reopened.purchase).not.toHaveBeenCalled();
});

test("다시 확인하기: 티켓만 있고 입력이 없으면 사주를 다시 받음", async () => {
  const app = setup();
  await app.api.confirmOrder("before", new AbortController().signal);
  expect(await resumePurchase(app)).toEqual({ kind: "needs-birth" });
});

test("티켓으로 만들기에서 티켓이 없으면 결제하지 않음", async () => {
  const app = setup();
  const result = startReport(app, { ...INPUT, sku: null });
  await vi.advanceTimersByTimeAsync(60_000);
  expect(await result).toEqual({ kind: "no-ticket" });
  expect(app.purchase).not.toHaveBeenCalled();
});

test("만들기의 답을 잃은 뒤 그 리포트를 지워도 같은 사주로 다시 살 수 있음", async () => {
  const app = setup();
  app.api.createBreaks = "after";
  expect(await run(app)).toEqual({ kind: "resume-later" });
  app.api.createBreaks = null;
  await app.api.deleteReport(app.api.made[0]?.number ?? "");
  expect(await run(app)).toMatchObject({ kind: "report" });
  expect(app.purchase).toHaveBeenCalledTimes(2);
});
