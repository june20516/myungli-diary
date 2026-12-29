import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

const MAX_BYTES = 2 * 1024 * 1024;

/** 그림이 규칙에 맞지 않습니다. */
export class ScreenshotError extends Error {
  override readonly name = 'ScreenshotError';
}

/** 산출물 목록(`index.json`)의 한 항목. 모양은 `docs/workflow.md` §7과 같습니다. */
export interface ArtifactEntry {
  id: string;
  title: string;
  kind: 'screenshot';
  file: string;
  date: string;
  milestone: string;
  screens: string[];
  decisions: string[];
  status: 'draft' | 'chosen' | 'superseded';
  note: string;
}

interface Shot {
  readonly file: string;
  readonly screen: string;
  readonly state: string;
}

/** 화면마다 있는 상태. `default`는 늘 됩니다. */
export type ScreenStates = ReadonlyMap<string, readonly string[]>;

/** Maestro가 남긴 이름(`<화면>__<상태>-<흐름>.png`)을 화면과 상태로 나눕니다. */
export function shotOf(file: string, screens: ScreenStates): Shot {
  const [screen = '', rest] = file.replace(/\.png$/, '').split('__');
  const states = screens.get(screen);
  if (rest === undefined || !states) {
    throw new ScreenshotError(`IA에 없는 화면이거나 이름이 틀립니다: ${file}`);
  }
  // 상태와 흐름의 이름에 모두 `-`가 있어, 아는 상태 가운데 가장 긴 것을 고릅니다.
  const state = ['default', ...states]
    .filter((candidate) => rest === candidate || rest.startsWith(`${candidate}-`))
    .sort((a, b) => b.length - a.length)[0];
  if (state === undefined) throw new ScreenshotError(`IA에 없는 상태입니다: ${file}`);
  return { file, screen, state };
}

/**
 * E2E 그림을 `<날짜>-<화면>-<상태>.png`로 복사하고 목록에 올립니다. 등록한 id를 돌려줍니다.
 *
 * 여러 흐름이 같은 화면과 상태를 찍었으면 이름이 앞선 것 하나만 씁니다. 전에 등록한 그림은 지우지 않고
 * `superseded`로 바꿉니다. 하나라도 규칙에 어긋나면 아무것도 쓰지 않고 던집니다.
 */
export function registerScreenshots(options: {
  sourceDir: string;
  artifactsDir: string;
  date: string;
  milestone: string;
  screens: ScreenStates;
  decisions?: readonly string[];
  knownDecisions: ReadonlySet<string>;
}): string[] {
  const { sourceDir, artifactsDir, date, milestone, screens, decisions = [] } = options;
  const unknown = decisions.find((decision) => !options.knownDecisions.has(decision));
  if (unknown !== undefined) throw new ScreenshotError(`결정 로그에 없는 결정: ${unknown}`);

  const files = readdirSync(sourceDir)
    .filter((file) => file.endsWith('.png'))
    .sort();
  const shots = new Map<string, Shot>();
  for (const file of files) {
    const shot = shotOf(file, screens);
    if (statSync(join(sourceDir, file)).size > MAX_BYTES) {
      throw new ScreenshotError(`2MB를 넘습니다: ${file}`);
    }
    const key = `e2e.${shot.screen}.${shot.state}`;
    if (!shots.has(key)) shots.set(key, shot);
  }

  mkdirSync(artifactsDir, { recursive: true });
  const indexPath = join(artifactsDir, 'index.json');
  let entries = existsSync(indexPath)
    ? (JSON.parse(readFileSync(indexPath, 'utf8')) as ArtifactEntry[])
    : [];
  for (const [key, { file, screen, state }] of shots) {
    const fileName = `${date}-${screen}-${state}.png`;
    copyFileSync(join(sourceDir, file), join(artifactsDir, fileName));
    const others = entries.filter(({ id }) => id !== `${key}.${date}`);
    const isSameShot = ({ id }: ArtifactEntry) => id.startsWith(`${key}.`);
    const hasNewer = others.some((entry) => isSameShot(entry) && entry.date > date);
    entries = [
      ...others.map((entry) =>
        isSameShot(entry) && entry.date < date
          ? { ...entry, status: 'superseded' as const }
          : entry,
      ),
      {
        id: `${key}.${date}`,
        title: `${screen} (${state}) E2E 스크린샷`,
        kind: 'screenshot',
        file: fileName,
        date,
        milestone,
        screens: [screen],
        decisions: [...decisions],
        status: hasNewer ? 'superseded' : 'draft',
        note: `Maestro 흐름이 ${screen} 화면(${state})에 도착해 남긴 그림`,
      },
    ];
  }
  // 순서를 정해 diff가 흔들리지 않게 합니다.
  entries.sort((a, b) => (a.id < b.id ? -1 : 1));
  writeFileSync(indexPath, `${JSON.stringify(entries, null, 2)}\n`);
  return [...shots.keys()].map((key) => `${key}.${date}`);
}
