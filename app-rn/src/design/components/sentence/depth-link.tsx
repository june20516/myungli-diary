import { createContext, type ReactNode, use } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { AppIcon } from '../../elements/app-icon';
import { PaintedShape } from '../../elements/text-mask';
import { MIN_TARGET, verticalHitSlop } from '../../interaction/hit-slop';
import { InkPressable } from '../../interaction/ink-pressable';
import { type LineStyle, useLineMetrics } from '../../text/line-metrics';
import { useTextScaler } from '../../text/text-scale';
import { useTheme } from '../../theme/theme';
import { cssGradient } from '../../tokens/css-gradient';
import { iconSizes, radii, space } from '../../tokens/gen/tokens';

import { LinkLabel } from './link-label';

import { useMessages } from '@/core/l10n/messages-context';

/**
 * 근거와 해석을 볼 수 있는지(D118 ②, V112). 오늘 광고로 열었거나 광고 제거권 기간이면 참입니다. 날짜가 없는
 * 화면도 기준이 같아 앱 뿌리에서 한 번 줍니다.
 */
export const EvidenceUnlockedContext = createContext(false);

/** 근거 진입점(`depth-link` `parts.icon`). 머리 끝에서는 크기가 글자 배율을 따르지 않습니다. */
export const evidenceIcon = {
  name: 'bookOpenText',
  size: iconSizes.s20,
  minTarget: 48,
  unlockedAngle: 135,
} as const;

/** 아이콘은 줄이나 머리의 오른쪽 끝에 있어 왼쪽과 위아래로만 넓힙니다. */
const EVIDENCE_SLOP = evidenceIcon.minTarget - evidenceIcon.size;
export const evidenceHitSlop = {
  top: EVIDENCE_SLOP / 2,
  bottom: EVIDENCE_SLOP / 2,
  left: EVIDENCE_SLOP,
  right: 0,
};

export interface EvidenceLinkProps {
  /** 스크린리더가 읽을 항목 이름. 문장 끝이면 앞 문장의 항목, 머리 끝이면 시트나 구역의 이름입니다. */
  subject: string;
  /** 근거 시트를 엽니다. */
  onPress: () => void;
  testID?: string;
}

/**
 * 근거 진입점의 모습. 볼 수 있는 날이면 선을 `gradient.unlocked`로 칠합니다. 문장 안에서는 원래 앱처럼 그 글자
 * 크기(`besideFontSize`)와 같은 배율로 커집니다.
 */
export function EvidenceIcon({ besideFontSize }: { besideFontSize?: number }) {
  const { colors, gradients } = useTheme();
  const isUnlocked = use(EvidenceUnlockedContext);
  const scalesWithText = besideFontSize !== undefined && { like: besideFontSize };
  const drawn = useTextScaler(scalesWithText)(evidenceIcon.size);
  const frame = { width: drawn, height: drawn };
  const icon = (
    <AppIcon
      name={evidenceIcon.name}
      size={evidenceIcon.size}
      weight="regular"
      color={colors.actionPrimary}
      scalesWithText={scalesWithText}
    />
  );
  if (!isUnlocked) return icon;
  return (
    <View style={frame}>
      <PaintedShape
        shape={icon}
        paint={
          <View
            testID="evidence-icon-unlocked"
            style={[
              frame,
              { backgroundImage: cssGradient(gradients.unlocked, evidenceIcon.unlockedAngle) },
            ]}
          />
        }
      />
    </View>
  );
}

/** 근거 시트로 가는 아이콘(`depth-link`의 `head-end`, V63). 문장 끝에는 `RenderedTextView`가 놓습니다. */
export function EvidenceLink({
  subject,
  onPress,
  testID,
  style,
  hitSlop = evidenceHitSlop,
  children = <EvidenceIcon />,
}: EvidenceLinkProps & {
  hitSlop?: typeof evidenceHitSlop;
  style?: StyleProp<ViewStyle>;
  /** 모습. 글 안에 따로 그렸으면 null을 줍니다. */
  children?: ReactNode;
}) {
  const { colors } = useTheme();
  const { depthLinkEvidence } = useMessages();
  return (
    <InkPressable
      accessibilityLabel={depthLinkEvidence({ subject })}
      onPress={onPress}
      hitSlop={hitSlop}
      inkColor={colors.actionPrimary}
      borderRadius={radii.xs}
      testID={testID}
      style={style}
    >
      {children}
    </InkPressable>
  );
}

/** 문단 아래에서 다른 페이지로 가는 글자 링크(`depth-link`의 `navigate`, V32). */
export function PageLink({
  label,
  onPress,
  marginTop = space.s12,
  testID,
}: {
  label: string;
  onPress: () => void;
  marginTop?: number;
  testID?: string;
}) {
  const { colors } = useTheme();
  const { height } = useLineMetrics({ type: 'labelLg' });
  return (
    <InkPressable
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={verticalHitSlop(height, MIN_TARGET)}
      inkColor={colors.actionPrimary}
      borderRadius={radii.xs}
      testID={testID}
      style={[styles.pageLink, { marginTop }]}
    >
      <LinkLabel label={label} color={colors.actionPrimary} />
    </InkPressable>
  );
}

/**
 * 시트 머리나 구역 머리와 그 오른쪽 끝의 근거 진입점(V130). 머리가 여러 줄이면 아이콘은 첫 줄 가운데에
 * 남습니다. `link`가 없으면 머리만 그립니다(V123).
 */
export function EvidenceHeadRow({
  head,
  link,
  headLine,
  linkTop = 0,
}: {
  head: ReactNode;
  link: EvidenceLinkProps | undefined;
  /** 여러 줄이 될 수 있는 머리의 글자. 없으면 머리 전체 높이의 가운데에 맞춥니다. */
  headLine?: LineStyle;
  /** 머리 안쪽의 위 여백. 아이콘도 그만큼 내립니다. */
  linkTop?: number;
}) {
  if (!link) return head;
  const evidence = <EvidenceLink {...link} />;
  return (
    <View style={[styles.headRow, headLine && styles.alignedToFirstLine]}>
      <View style={styles.head}>{head}</View>
      <View style={{ paddingTop: linkTop }}>
        {headLine ? <FirstLine line={headLine}>{evidence}</FirstLine> : evidence}
      </View>
    </View>
  );
}

const FirstLine = ({ line, children }: { line: LineStyle; children: ReactNode }) => (
  <View style={[styles.firstLine, { height: useLineMetrics(line).height }]}>{children}</View>
);

const styles = StyleSheet.create({
  pageLink: { alignSelf: 'flex-start' },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: space.s12 },
  alignedToFirstLine: { alignItems: 'flex-start' },
  head: { flex: 1 },
  firstLine: { justifyContent: 'center' },
});
