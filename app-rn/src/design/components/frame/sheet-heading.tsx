import { createContext, type ReactNode, use, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { focusReader } from '../../elements/focus-reader';
import type { ViewHandle } from '../../interaction/ink-pressable';
import { patterns } from '../../interaction/patterns';
import { space } from '../../tokens/gen/tokens';

/** 시트가 열릴 때 스크린리더 초점을 받을 제목 하나를 정합니다. */
interface OpeningFocus {
  /** 먼저 생긴 제목 하나만 받아들입니다. */
  claim(heading: ViewHandle): void;
}

export const OpeningFocusContext = createContext<OpeningFocus | null>(null);

/** 시트가 다 올라오면 첫 제목으로 초점을 옮깁니다. 제목이 아직 없으면 시트 이름을 읽습니다. */
export function useOpeningFocus(label: string): OpeningFocus {
  const [focus] = useState(createOpeningFocus);
  useEffect(() => {
    const timer = setTimeout(() => {
      focus.open(label);
    }, patterns.sheetEnter.duration);
    return () => {
      clearTimeout(timer);
    };
    // 이름이 나중에 바뀌어도 다시 읽지 않습니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus]);
  return focus;
}

function createOpeningFocus(): OpeningFocus & { open(label: string): void } {
  let first: ViewHandle | undefined;
  let isOpen = false;
  return {
    claim(heading) {
      if (first) return;
      first = heading;
      if (isOpen) focusReader(heading);
    },
    open(label) {
      isOpen = true;
      if (first) focusReader(first);
      else AccessibilityInfo.announceForAccessibility(label);
    },
  };
}

/** 제목 위 여백(핸들 자리 아래). 제목과 나란히 놓는 것이 세로 자리를 맞출 때 씁니다. */
export const SHEET_HEADING_TOP_GAP = space.s8;

/** 시트 안의 제목. 첫 제목은 시트가 열릴 때 스크린리더 초점을 받습니다. */
export function SheetHeading({ children }: { children: ReactNode }) {
  const focus = use(OpeningFocusContext);
  const heading = useRef<ViewHandle>(null);
  useEffect(() => {
    if (heading.current) focus?.claim(heading.current);
  }, [focus]);
  return (
    <View ref={heading} accessible accessibilityRole="header" style={styles.heading}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ heading: { marginTop: SHEET_HEADING_TOP_GAP } });
