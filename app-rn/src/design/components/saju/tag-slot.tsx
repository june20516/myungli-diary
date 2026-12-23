import { StyleSheet, View } from 'react-native';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { StatusTag } from '../../elements/tags';

/** 기둥이 줄의 어느 끝인지. 끝 기둥의 꼬리표는 줄 밖으로 넘치지 않습니다. */
export type TagEdge = 'none' | 'start' | 'end';

export function tagEdgeOf(index: number, count: number): TagEdge {
  if (index === 0) return 'start';
  return index === count - 1 ? 'end' : 'none';
}

/**
 * 기둥 아래 꼬리표 자리(V53). 자리의 폭은 기둥과 같고, 꼬리표가 더 넓으면 `maxWidth`까지 이웃의 빈 자리로 넘칩니다.
 * 꼬리표는 줄에 하나뿐이라 겹치지 않습니다.
 */
export function TagSlot({
  label,
  isVisible,
  width,
  maxWidth,
  edge,
}: {
  label: string;
  /** 거짓이면 높이만 남깁니다. */
  isVisible: boolean;
  width: number;
  maxWidth: number;
  edge: TagEdge;
}) {
  const overflow = width - maxWidth;
  const room = {
    none: { marginHorizontal: overflow / 2, alignItems: 'center' },
    start: { marginEnd: overflow, alignItems: 'flex-start' },
    end: { marginStart: overflow, alignItems: 'flex-end' },
  } as const;
  return (
    <View {...hiddenFromReader} testID="tag-slot" pointerEvents="none" style={{ width }}>
      <View testID="tag-room" style={[{ width: maxWidth }, room[edge]]}>
        {/* 기둥보다 좁은 꼬리표는 끝 기둥에서도 가운데에 둡니다. */}
        <View style={[styles.tag, { minWidth: width, opacity: isVisible ? 1 : 0 }]}>
          <StatusTag label={label} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ tag: { alignItems: 'center' } });
