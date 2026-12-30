// design이 준 자바스크립트의 형식. 값과 동작은 docs/identity/design/web/toss/story가 기준입니다.
type StickerColor = "hot" | "sun" | "blue";
type SheepPose = "front" | "chew" | "back" | "nap" | "friends" | "jump" | "star" | "trip" | "wow"
  | "cheer" | "umbrella" | "note" | "desk" | "piggy" | "stretch" | "look" | "walk" | "calendar" | "wave";

type StickerKind =
  | { readonly sheep: SheepPose }
  | { readonly prop: string }
  | { readonly crowd: true }
  | { readonly word: string; readonly color: StickerColor }
  | { readonly hanja: string; readonly color: StickerColor }
  /** 모르는 방향이면 arrow가 없습니다. */
  | { readonly arrow: number | undefined; readonly color: StickerColor };

/** 자리와 폭은 정사각형 무대의 백분율 */
type Sticker = StickerKind & { readonly x: number; readonly y: number; readonly width: number; readonly turn: number };

type StickerPicture =
  | { readonly kind: "open" | "theme" | "rarity" | "home" | "making" }
  | { readonly kind: "tag"; readonly prop: string; readonly sheep: SheepPose | undefined; readonly count: number | undefined }
  | { readonly kind: "trip"; readonly direction: string }
  | { readonly kind: "best"; readonly prop: string; readonly weekday: string }
  | { readonly kind: "end" | "share"; readonly props: readonly string[] }
  | { readonly kind: "chapter"; readonly sheep: SheepPose; readonly prop?: string | undefined }
  | { readonly kind: "alone"; readonly prop: string };

declare module "@design/web/toss/story/picture.js" {
  export function pictureOf(picture: StickerPicture): readonly Sticker[];
  /** 바탕의 옅기. 0이 가장 진합니다. */
  export function calmOf(kind: StickerPicture["kind"], tagIndex?: number): number;
  export function posesOf(owns: readonly (SheepPose | undefined)[], others: readonly SheepPose[]): readonly SheepPose[];
}
declare module "@design/web/toss/story/sheep.js" {
  export function sheepSvg(pose: SheepPose, folder: string, moving: boolean): string;
}
declare module "@design/web/toss/story/film.js" {
  export function startFilm(canvas: HTMLCanvasElement): { show(scene: number, calm?: number): void; stop(): void } | null;
}
