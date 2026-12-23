import type { ComponentProps, ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { SectionCard } from './page-layouts';
import { SectionHeader, sectionHeader } from './section-header';

type SectionProps = ComponentProps<typeof SectionHeader> & { children: ReactNode };

/** 제목과 그 아래의 내용. 섹션 사이(`sectionHeader.sectionGap`)는 놓는 쪽이 줍니다. */
export const Section = ({ children, ...header }: SectionProps) => (
  <View>
    <SectionHeader {...header} />
    <View style={styles.content}>{children}</View>
  </View>
);

/** 내용이 흰 카드에 담기는 섹션. */
export const CardSection = ({
  cardStyle,
  children,
  ...header
}: SectionProps & { cardStyle?: StyleProp<ViewStyle> }) => (
  <Section {...header}>
    <SectionCard style={cardStyle}>{children}</SectionCard>
  </Section>
);

const styles = StyleSheet.create({ content: { marginTop: sectionHeader.contentGap } });
