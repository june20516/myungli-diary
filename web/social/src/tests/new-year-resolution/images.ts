// 결과 그림 49장(design results/<id>.webp)과 소품 17장(props/<이름>.webp)을 복사하지 않고 그 자리에서 읽어, 빌드가 해시 이름으로 내보냅니다.
import type { ImageMetadata } from "astro";

const files = import.meta.glob<ImageMetadata>("@design/web/self-test/new-year-resolution/results/*.webp", { eager: true, import: "default" });

const byId = new Map(Object.entries(files).map(([path, image]) => [path.replace(/^.*\/([^/]+)\.webp$/, "$1"), image]));

export function resultImage(resultId: string): ImageMetadata {
  const image = byId.get(resultId);
  if (!image) throw new Error(`결과 그림이 없음: ${resultId}`);
  return image;
}

const propFiles = import.meta.glob<ImageMetadata>("@design/web/self-test/new-year-resolution/props/*.webp", { eager: true, import: "default" });

const propByName = new Map(Object.entries(propFiles).map(([path, image]) => [path.replace(/^.*\/([^/]+)\.webp$/, "$1"), image]));

/** 소품 이름: 종이, 쪽지 넷, 테이프 여섯, 문구 소품 여섯(design 명세 "공통"). */
export type PropName =
  | "paper"
  | "note-yellow"
  | "note-peach"
  | "note-mint"
  | "note-lavender"
  | "tape-yellow"
  | "tape-coral"
  | "tape-mint"
  | "tape-lavender"
  | "tape-kraft"
  | "tape-white"
  | "clip"
  | "pin"
  | "magnet"
  | "star"
  | "heart"
  | "pencil";

export function propImage(name: PropName): ImageMetadata {
  const image = propByName.get(name);
  if (!image) throw new Error(`소품 그림이 없음: ${name}`);
  return image;
}
