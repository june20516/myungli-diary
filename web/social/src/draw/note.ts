// design 쪽지 그림(props/note-*.webp)의 9칸 값과 글을 두지 않는 자리. 화면(CSS), OG(sharp), 저장 그림(canvas)이 함께 씁니다(Node API 없음).

/** 원본에서 테두리로 자르는 폭(`border-image-slice`). */
export const NOTE_SLICE = 118;
/** 화면 쪽지의 테두리 폭(`border-image-width`). 아래 두 영역 크기의 기준입니다. */
export const NOTE_PROP_BORDER = 64;
/** 테두리 64px일 때 위 접착띠 높이. 테두리를 늘리면 같은 비율로 커집니다. */
export const NOTE_STRIP = 36;
/** 테두리 64px일 때 오른쪽 아래 말린 귀퉁이 한 변. */
export const NOTE_CURL = 56;

export type NoteColor = "yellow" | "peach" | "mint" | "lavender";
