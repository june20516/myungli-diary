import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, test, vi } from "vitest";
import { cachedPng } from "../src/og/cache.ts";

const made: string[] = [];
function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "og-cache-"));
  made.push(dir);
  return dir;
}

afterEach(() => {
  vi.unstubAllEnvs();
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function renderer(byte: number) {
  return vi.fn(async () => new Uint8Array([byte]));
}

describe("OG 빌드 캐시", () => {
  test("같은 입력이면 한 번만 그리고 같은 바이트를 돌려줌", async () => {
    const cache = tempDir();
    const image = join(tempDir(), "a.webp");
    writeFileSync(image, "그림1");
    const render = renderer(1);
    const first = await cachedPng({ name: "등산" }, [image], render, cache);
    const second = await cachedPng({ name: "등산" }, [image], render, cache);
    expect(render).toHaveBeenCalledTimes(1);
    expect([...second]).toEqual([...first]);
    expect(readdirSync(cache)).toHaveLength(1);
  });

  test("글이 바뀌면 다시 그림", async () => {
    const cache = tempDir();
    const render = renderer(1);
    await cachedPng({ name: "등산" }, [], render, cache);
    await cachedPng({ name: "캠핑" }, [], render, cache);
    expect(render).toHaveBeenCalledTimes(2);
  });

  test("그림 파일 내용이 바뀌면 다시 그림(폴더도 아래 파일을 봄)", async () => {
    const cache = tempDir();
    const props = tempDir();
    writeFileSync(join(props, "tape.webp"), "테이프1");
    const render = renderer(1);
    await cachedPng({ name: "등산" }, [props], render, cache);
    writeFileSync(join(props, "tape.webp"), "테이프2");
    await cachedPng({ name: "등산" }, [props], render, cache);
    expect(render).toHaveBeenCalledTimes(2);
  });

  test("OG_CACHE=off면 늘 그리고 캐시에 남기지 않음", async () => {
    vi.stubEnv("OG_CACHE", "off");
    const cache = tempDir();
    const render = renderer(1);
    await cachedPng({ name: "등산" }, [], render, cache);
    await cachedPng({ name: "등산" }, [], render, cache);
    expect(render).toHaveBeenCalledTimes(2);
    expect(readdirSync(cache)).toHaveLength(0);
  });
});
