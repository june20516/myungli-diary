// design의 그림 주소. 빌드하면 이름이 바뀌므로 파일 이름으로 찾습니다.
const FILES = import.meta.glob<string>("@design/web/toss/story/img/*.webp", { eager: true, query: "?url", import: "default" });
const URLS = new Map(Object.entries(FILES).map(([path, url]) => [path.slice(path.lastIndexOf("/") + 1, -".webp".length), url]));

export function imageUrl(name: string): string {
  const url = URLS.get(name);
  if (url === undefined) throw new Error(`없는 그림: ${name}`);
  return url;
}
export const sheepUrl = (pose: SheepPose) => imageUrl(`sheep-${pose}`);
