import { createContext, use } from 'react';

/** 화면 아래에 붙은 틀(탭 바와 그 위 광고 배너)의 높이. 틀이 없으면 0입니다. */
export const BottomBarInsetContext = createContext(0);

export const useBottomBarInset = (): number => use(BottomBarInsetContext);
