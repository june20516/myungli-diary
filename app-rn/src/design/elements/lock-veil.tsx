import { StyleSheet, View } from 'react-native';

import { TargetBlur } from '../../../modules/target-blur';
import { AppText, INVISIBLE_TEXT, TextSpan } from '../text/app-text';
import { useTheme } from '../theme/theme';
import { space } from '../tokens/gen/tokens';

import { AppIcon, iconSizeBeside } from './app-icon';
import { hiddenFromReader } from './hidden-from-reader';

import type { components } from '@/core/api/gen/schema';
import { plainTextOf } from '@/core/api/rendered-text';
import type { AppLanguage } from '@/core/l10n/messages';
import { useLanguage } from '@/core/l10n/messages-context';

type RenderedText = components['schemas']['RenderedText'];

/** 잠긴 구역의 본문 줄 수(`lock.veil.lines`). 앞부분을 포함하고, 실제 문장 길이와 맞추지 않습니다(D106). */
export const lockVeilLines = { basis: 3, source: 2, personal: 3, sentenceBlock: 2 } as const;

/** 흐린 자리값의 흐림(표준편차)과 투명도. */
export const lockVeilBlur = { sigma: 6, opacity: 0.5 } as const;

/**
 * 흐려서 읽을 수 없게 그리는 뜻 없는 글자(`lock.veil.placeholder`). 스크린리더에서도 빠지므로 원고를 거치지
 * 않습니다.
 */
export const lockVeilPlaceholders: Readonly<Record<AppLanguage, string>> = {
  ko: '가나다 라마바사 아자차카 타파하 거너더 러머버 서어저 처커터 퍼허 ',
  en: 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do ',
  ja: 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほ',
};

/** 자리값을 이어 붙일 최소 글자 수. 넓은 화면의 세 줄도 넉넉히 채우고, 넘치는 몫은 줄 수에서 잘립니다. */
const FILL_LENGTH = 600;

export interface LockVeilProps {
  /** 앞부분을 포함한 본문 줄 수. */
  lines: number;
  /** 스크린리더가 끝에 읽는 상태 낱말("잠김"). */
  stateLabel: string;
  /** 보이는 구역 제목. 없으면 본문만입니다. */
  title?: string;
  /** 제목 줄 없이 스크린리더만 읽는 구역 이름. */
  spokenTitle?: string;
  /** server가 준 문장 앞부분. 없으면 자리값만입니다. */
  lead?: RenderedText;
  testID?: string;
}

/**
 * 잠긴 구역 하나(`lock.veil`, D60, D106). server가 준 앞 2, 3 단어는 또렷하게 두고, 같은 줄부터 뜻 없는
 * 자리값을 흐리게 이어 채웁니다. 실제 내용은 내려받지 않습니다.
 *
 * 같은 글을 두 층으로 겹쳐 그립니다. 또렷한 층은 앞부분만, 흐린 층은 자리값만 보입니다. 두 층의 글이 같아
 * 줄바꿈 자리도 같습니다. 흐림은 움직임이 아니라서 동작 줄이기에서도 그대로 둡니다.
 */
export function LockVeil({ lines, stateLabel, title, spokenTitle, lead, testID }: LockVeilProps) {
  const leadText = lead ? plainTextOf(lead).trim() : '';
  const label = [spokenTitle ?? title, leadText, stateLabel].filter(Boolean).join(', ');
  return (
    <View accessible accessibilityLabel={label} testID={testID ?? 'lock-veil'}>
      <View {...hiddenFromReader} style={styles.section}>
        {title !== undefined && <LockedTitle title={title} />}
        <View testID="lock-veil-body">
          <VeilText layer="clear" lead={leadText} lines={lines} />
          <TargetBlur sigma={lockVeilBlur.sigma} style={styles.veil}>
            <VeilText layer="veil" lead={leadText} lines={lines} />
          </TargetBlur>
        </View>
      </View>
    </View>
  );
}

function LockedTitle({ title }: { title: string }) {
  const { colors, type } = useTheme();
  return (
    <View style={styles.title}>
      <AppIcon
        name="lockSimple"
        size={iconSizeBeside(type.labelMd.fontSize)}
        weight="regular"
        color={colors.textSecondary}
        scalesWithText
      />
      <AppText type="labelMd" color={colors.textSecondary} style={styles.titleText}>
        {title}
      </AppText>
    </View>
  );
}

function VeilText({
  layer,
  lead,
  lines,
}: {
  layer: 'clear' | 'veil';
  lead: string;
  lines: number;
}) {
  const { colors } = useTheme();
  const unit = lockVeilPlaceholders[useLanguage()];
  const fill = unit.repeat(Math.ceil(FILL_LENGTH / unit.length));
  const isClear = layer === 'clear';
  return (
    <AppText
      type="sentenceBody"
      hanjaFallback
      numberOfLines={lines}
      ellipsizeMode="clip"
      testID={`lock-veil-${layer}`}
    >
      {lead !== '' && (
        <TextSpan color={isClear ? colors.textPrimary : INVISIBLE_TEXT}>{`${lead} `}</TextSpan>
      )}
      <TextSpan color={isClear ? INVISIBLE_TEXT : colors.textPrimary}>{fill}</TextSpan>
    </AppText>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.s8 },
  title: { flexDirection: 'row', alignItems: 'center', gap: space.s4 },
  titleText: { flexShrink: 1 },
  veil: { ...StyleSheet.absoluteFill, opacity: lockVeilBlur.opacity },
});
