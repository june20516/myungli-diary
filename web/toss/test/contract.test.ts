// 가짜 server가 내주는 답이 계약(server의 openapi.yaml)과 같은지. 가짜가 계약과 다르면 다른 시험이 모두 통과해도 진짜 server에서 깨집니다.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { expect, test } from "vitest";
import { parse } from "yaml";
import { REPORTS } from "../preview/reports.ts";
import { createFakeServer } from "../src/api/fake.ts";
import type { Token } from "../src/api/session.ts";
import type { Birth, Person } from "../src/birth/types.ts";

interface Schema {
  readonly description?: string;
  readonly enum?: readonly string[] | undefined;
  readonly properties?: object;
  readonly additionalProperties?: unknown;
}
interface OpenApi { readonly components: { readonly schemas: Readonly<Record<string, Schema>> } }

const CONTRACT = parse(readFileSync(new URL("../../../server/api/openapi.yaml", import.meta.url), "utf8")) as OpenApi;

/** 계약에 없는 필드도 잡습니다. 진짜 server가 주지 않는 것을 화면이 기대하면 안 됩니다. 열린 enum은 모르는 값도 받습니다. */
function strict(schema: Schema): Schema {
  if (schema.description?.includes("열린 enum") === true && schema.enum !== undefined) return { ...schema, enum: undefined };
  return schema.properties === undefined ? schema : { additionalProperties: false, ...schema };
}
const schemas = Object.fromEntries(Object.entries(CONTRACT.components.schemas).map(([name, schema]) => [name, strict(schema)]));

// openapi만의 낱말(example 등)이 있어 strict를 끕니다.
const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
ajv.addSchema(JSON.parse(JSON.stringify({ $id: "contract", components: { schemas } })) as object);

/** 계약과 다른 곳. 같으면 비어 있습니다. */
function differences(name: string, answer: unknown): readonly string[] {
  const validate = ajv.getSchema(`contract#/components/schemas/${name}`);
  if (validate === undefined) throw new Error(`계약에 ${name}이 없음`);
  // 필드의 값이 undefined이면 JSON에는 없습니다.
  void validate(JSON.parse(JSON.stringify(answer)));
  return (validate.errors ?? []).map(({ instancePath, message, params }) => `${instancePath} ${message ?? ""} ${JSON.stringify(params)}`);
}

const SOLAR: Birth = { calendar: "solar", date: { year: 1990, month: 5, day: 15 }, isLeapMonth: false, time: { status: "known", value: "14:30" }, gender: "female", timezone: "Asia/Seoul", place: { status: "not_asked" } };
const LUNAR: Birth = { ...SOLAR, calendar: "lunar", isLeapMonth: true, time: { status: "unknown" }, timezone: "America/New_York", place: { status: "city", cityId: "5128581" } };
const PEOPLE: readonly Person[] = [{ name: "가람", birth: SOLAR }, { name: "나래", birth: LUNAR }];
const signal = new AbortController().signal;

/** 두 사람의 리포트를 산 server. 티켓 한 장은 쓰지 않은 채로 둡니다. */
async function serverWithReports() {
  const server = createFakeServer();
  for (const [index, person] of PEOPLE.entries()) {
    await server.confirmOrder(`order-${String(index)}`, signal);
    const [ticket] = await server.unusedTickets();
    if (ticket === undefined) throw new Error("티켓이 없음");
    await server.createReport(ticket.id, person);
  }
  await server.confirmOrder("order-left", signal);
  return server;
}

test("다른 답은 다르다고 함", async () => {
  const [report] = await (await serverWithReports()).reports();
  expect(differences("ContentReportSummary", { ...report, title: { segments: [{ text: "묻고 배우는 해" }] } })).toHaveLength(1);
  expect(differences("ContentReportSummary", { ...report, unknown: "" })).toHaveLength(1);
});

test("목록", async () => {
  const server = await serverWithReports();
  const items = await server.reports();
  expect(items).toHaveLength(PEOPLE.length);
  expect(differences("ContentReportList", { items })).toEqual([]);
});

test.each(["making", "failed", "refunded"] as const)("%s인 리포트의 목록에는 완성된 리포트의 값이 없음", async (status) => {
  const server = createFakeServer();
  server.newStatus = status;
  await server.confirmOrder("order", signal);
  const [ticket] = await server.unusedTickets();
  await server.createReport(ticket?.id ?? "", { name: "가람", birth: SOLAR });
  const items = await server.reports();
  expect(differences("ContentReportList", { items })).toEqual([]);
  expect(items[0]).not.toHaveProperty("title");
  expect(items[0]).not.toHaveProperty("dayLevels");
});

test("새로 만든 리포트와 다시 만드는 리포트", async () => {
  const server = await serverWithReports();
  const [ticket] = await server.unusedTickets();
  const created = await server.createReport(ticket?.id ?? "", { name: "다온", birth: SOLAR });
  if (created.kind !== "made") throw new Error("만들지 못함");
  expect(differences("ContentReport", created.report)).toEqual([]);
  expect(differences("ContentReport", await server.retryReport(created.report.number))).toEqual([]);
});

test.each(Object.entries(REPORTS))("시험 화면의 리포트 %s", async (_kind, body) => {
  const server = await serverWithReports();
  server.body = () => body;
  const [{ number } = { number: "" }] = await server.reports();
  const opened = await server.report(number);
  expect(opened?.body).toBe(body);
  expect(differences("ContentReport", { ...opened?.summary, newYear: opened?.body })).toEqual([]);
});

test("결제 전 확인", async () => {
  const server = createFakeServer();
  for (const person of PEOPLE) {
    const { kind, ...answer } = await server.check(person);
    expect(kind).toBe("accepted");
    expect(differences("ContentReportCheck", answer)).toEqual([]);
  }
});

test("주문의 답이자 목록에 오르는 티켓", async () => {
  const items = await (await serverWithReports()).unusedTickets();
  expect(items).toHaveLength(1);
  expect(differences("ContentTicketList", { items })).toEqual([]);
});

test("도시", async () => {
  const items = await createFakeServer().cities("뉴", signal);
  expect(items).toHaveLength(2);
  expect(differences("CityList", { dataVersion: "", items })).toEqual([]);
});

test("로그인", () => {
  const token: Token = { accessToken: "token", expiresAt: "2026-12-29T01:00:00Z" };
  expect(differences("BuyerSession", token)).toEqual([]);
});
