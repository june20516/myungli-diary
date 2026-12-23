import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import type { SlotId } from '@/core/ia/ia';
import { SectionCard } from '@/design/components/frame/page-layouts';
import { SectionHeader, sectionHeader } from '@/design/components/frame/section-header';

/** 제목과 그 아래의 내용. 앞 섹션과의 사이를 스스로 둡니다. */
export const TodaySection = ({
  title,
  slotId,
  trailing,
  children,
}: {
  title: string;
  slotId?: SlotId;
  trailing?: ReactNode;
  children: ReactNode;
}) => (
  <View style={styles.section}>
    <SectionHeader title={title} trailing={trailing} {...(slotId && { titleSlotId: slotId })} />
    <View style={styles.content}>{children}</View>
  </View>
);

/** 내용이 흰 카드에 담기는 섹션. */
export const TodayCardSection = ({
  cardStyle,
  children,
  ...section
}: Parameters<typeof TodaySection>[0] & { cardStyle?: StyleProp<ViewStyle> }) => (
  <TodaySection {...section}>
    <SectionCard style={cardStyle}>{children}</SectionCard>
  </TodaySection>
);

const styles = StyleSheet.create({
  section: { marginTop: sectionHeader.sectionGap },
  content: { marginTop: sectionHeader.contentGap },
});
