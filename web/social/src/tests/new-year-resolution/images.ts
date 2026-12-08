// 결과 그림 49장(design results/<id>.webp)을 복사하지 않고 그 자리에서 읽어, 빌드가 해시 이름으로 내보냅니다.
import type { ImageMetadata } from "astro";

const files = import.meta.glob<ImageMetadata>("@design/web/self-test/new-year-resolution/results/*.webp", { eager: true, import: "default" });

const byId = new Map(Object.entries(files).map(([path, image]) => [path.replace(/^.*\/([^/]+)\.webp$/, "$1"), image]));

export function resultImage(resultId: string): ImageMetadata {
  const image = byId.get(resultId);
  if (!image) throw new Error(`결과 그림이 없음: ${resultId}`);
  return image;
}
