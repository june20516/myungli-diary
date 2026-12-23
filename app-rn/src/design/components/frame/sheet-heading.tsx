import { createContext, type ReactNode, use, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';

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

/** 시트 제목의 위 여백(핸들 자리 아래). 여백 없이 두는 시트는 `topGap`으로 없앱니다. */
export const SHEET_HEADING_TOP_GAP = space.s8;

/** 시트의 제목이 되는 요소의 ref. 첫 제목은 시트가 열릴 때 스크린리더 초점을 받습니다. */
export function useSheetHeading() {
  const focus = use(OpeningFocusContext);
  const heading = useRef<ViewHandle>(null);
  useEffect(() => {
    if (heading.current) focus?.claim(heading.current);
  }, [focus]);
  return heading;
}

/** 시트 안의 제목. 안에 따로 누르는 것이 있으면 이것 대신 `useSheetHeading`을 씁니다. */
export function SheetHeading({
  topGap = SHEET_HEADING_TOP_GAP,
  label,
  children,
}: {
  topGap?: number;
  /** 읽는 이름. 없으면 안의 글을 읽습니다. */
  label?: string;
  children: ReactNode;
}) {
  const heading = useSheetHeading();
  return (
    <View
      ref={heading}
      accessible
      accessibilityRole="header"
      accessibilityLabel={label}
      style={{ marginTop: topGap }}
    >
      {children}
    </View>
  );
}
