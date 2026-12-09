// v2 테스트 첫 주소 og:image(AQ2 F11, E10, design V149): design이 원고로 찍은 고정 그림 og-start.jpg(1200x630)를 빌드에 그대로 싣습니다.
// v1 첫 주소에는 쓰지 않습니다(E13).
const files = import.meta.glob<ImageMetadata>("@design/web/quiz/*/og-start.jpg", { eager: true, import: "default" });

const V2_SUFFIX = "-v2";

/** 테스트 id의 첫 주소 og 그림. v2만 있고 v1은 undefined. */
export function startOgImage(testId: string): ImageMetadata | undefined {
  if (!testId.endsWith(V2_SUFFIX)) return undefined;
  const designTest = testId.slice(0, -V2_SUFFIX.length);
  const entry = Object.entries(files).find(([path]) => path.endsWith(`/quiz/${designTest}/og-start.jpg`));
  if (!entry) throw new Error(`design 첫 주소 og 그림이 없음: ${designTest}`);
  const [, image] = entry;
  if (image.width !== 1200 || image.height !== 630) throw new Error(`첫 주소 og 그림 크기 ${image.width}x${image.height}(1200x630이어야 함)`);
  return image;
}
