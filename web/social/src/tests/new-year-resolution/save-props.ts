// 저장 그림이 쓰는 소품 목록. 빌드(주소 만들기)와 브라우저(그리기)가 함께 씁니다.

/** 저장 그림이 쓰는 소품(design props). 앱 아이콘은 사이트 아이콘. */
export const SAVE_PROPS = ["paper", "note-yellow", "tape-yellow", "tape-mint", "star", "pencil", "icon"] as const;
export type SavePropName = (typeof SAVE_PROPS)[number];
