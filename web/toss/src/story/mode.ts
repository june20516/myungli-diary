// 첫머리의 스위치. 토스가 움직이는 그림을 받지 않으면 여기 한 곳만 바꿉니다.
export type StoryMode =
  /** 움직이는 그림. 동작 줄이기이거나 WebGL이 안 되면 멈춘 그림 */
  | "moving"
  /** 늘 멈춘 그림 */
  | "still"
  /** 첫머리 없이 본문부터 */
  | "off";

/** 토스에 올리는 앱의 값. 그림과 원고가 들어오면 "moving"으로 바꿉니다(#1991). */
export const STORY_MODE: StoryMode = "off";
