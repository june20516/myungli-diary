// 앱으로 가는 버튼의 앱 아이콘(design 셀프 테스트 v2 앱 유도 버튼 명세, AQ1-DS1). 원본 design logo/icon-small.png를 복사하지 않고 읽어 배율 2로 줄여 냅니다.
import { getImage } from "astro:assets";
import iconSmall from "@design/logo/icon-small.png";

/** 화면 크기 size(px)의 앱 아이콘 주소. 그림은 2배 크기로 만듭니다. */
export async function appIconSrc(size: number): Promise<string> {
  const image = await getImage({ src: iconSmall, width: size * 2, height: size * 2, format: "png" });
  return image.src;
}
