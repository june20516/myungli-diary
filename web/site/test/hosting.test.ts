import { readFileSync } from "node:fs";
import { dirname, isAbsolute, join, normalize, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";

const FIREBASE_JSON = fileURLToPath(new URL("../../firebase.json", import.meta.url));
const FIREBASERC = fileURLToPath(new URL("../../.firebaserc", import.meta.url));
const PROJECT_DIR = dirname(FIREBASE_JSON);

interface HostingSite {
  readonly target: string;
  readonly public: string;
  readonly rewrites?: readonly { readonly source: string; readonly run?: { readonly serviceId: string; readonly region: string } }[];
}

function hostingSites(): HostingSite[] {
  const config = JSON.parse(readFileSync(FIREBASE_JSON, "utf8")) as { hosting: HostingSite[] };
  return config.hosting;
}

describe("firebase.json Hosting", () => {
  test("사이트 둘: 랜딩과 social, 각자 빌드 출력", () => {
    expect(hostingSites().map((site) => [site.target, join(PROJECT_DIR, site.public)])).toEqual([
      ["landing", fileURLToPath(new URL("../dist", import.meta.url))],
      ["social", fileURLToPath(new URL("../../social/dist", import.meta.url))],
    ]);
  });

  // firebase deploy는 public을 프로젝트 폴더(firebase.json이 있는 곳) 기준으로 풀고, 밖이면 거절합니다.
  // 에뮬레이터는 이 검사를 하지 않아 e2e로는 잡히지 않습니다(#1379). 규칙은 firebase-tools lib/config.js Config.path.
  test.each(hostingSites().map((site) => [site.target, site.public] as const))("%s public이 프로젝트 폴더 안", (_target, publicDir) => {
    expect(isAbsolute(publicDir)).toBe(false);
    expect(relative(PROJECT_DIR, normalize(join(PROJECT_DIR, publicDir)))).not.toContain("..");
  });

  // 참여 집계를 같은 출처로 부르려는 경로(#1503). 빠지면 social 페이지의 /v1/self-tests/ 호출이 404 HTML로 갑니다.
  test("social이 /v1/self-tests/**를 server Cloud Run으로 넘김", () => {
    const social = hostingSites().find((site) => site.target === "social");
    expect(social?.rewrites).toEqual([{ source: "/v1/self-tests/**", run: { serviceId: "server", region: "asia-northeast3" } }]);
  });

  test(".firebaserc가 모든 프로젝트에 두 target을 정함", () => {
    const rc = JSON.parse(readFileSync(FIREBASERC, "utf8")) as { targets: Record<string, { hosting: Record<string, string[]> }> };
    for (const [project, targets] of Object.entries(rc.targets)) {
      expect(Object.keys(targets.hosting).sort(), project).toEqual(["landing", "social"]);
    }
  });
});
