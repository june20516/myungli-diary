/** 용어가 든 문장. */
export const sample = {
  segments: [
    { text: '오늘은 ' },
    { text: '식신', term: 'TenGod.SIKSIN' },
    { text: '의 기운이 강해서 마음에 담아 둔 말을 꺼내기 좋은 날이에요.' },
  ],
};

export const line = (text: string) => ({ segments: [{ text }] });
