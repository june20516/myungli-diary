// 토스의 답에 따라 켜고 끄는 것. 여기 한 곳만 바꿉니다.

/** 움직이는 그림. 첫머리 밖의 양은 "moving"일 때만 움직입니다. */
export type StoryMode =
  /** 움직이는 그림. 동작 줄이기이거나 WebGL이 안 되면 멈춘 그림 */
  | "moving"
  /** 늘 멈춘 그림 */
  | "still"
  /** 첫머리 없이 본문부터 */
  | "off";

/** 토스에 올리는 앱의 값 */
export const STORY_MODE: StoryMode = "moving";

/** 생성형 AI 고지. 끄면 첫 화면, 리포트의 끝, 파일, 공유 그림에서 함께 빠집니다. */
export const AI_NOTICE: boolean = true;
