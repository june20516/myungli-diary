import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { CardSection, Section } from '@/design/components/frame/section';
import { sectionHeader } from '@/design/components/frame/section-header';

/** 앞 섹션과의 사이를 스스로 두는 섹션. 없을 수도 있는 섹션이 많아 화면이 간격을 주지 않습니다. */
export const TodaySection = (props: ComponentProps<typeof Section>) => (
  <View style={styles.section}>
    <Section {...props} />
  </View>
);

/** 내용이 흰 카드에 담기는 섹션. */
export const TodayCardSection = (props: ComponentProps<typeof CardSection>) => (
  <View style={styles.section}>
    <CardSection {...props} />
  </View>
);

const styles = StyleSheet.create({ section: { marginTop: sectionHeader.sectionGap } });
