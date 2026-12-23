import { StyleSheet, View } from 'react-native';

import { isChartTimeUnknown } from '../application/chart-query';

import type { components } from '@/core/api/gen/schema';
import { formatDate } from '@/core/l10n/date-format';
import { branches } from '@/core/l10n/ganji';
import type { AppLanguage, Messages } from '@/core/l10n/messages';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import {
  birthCalendarTag,
  branchName,
  formatBirthClock,
  genderLabel,
} from '@/core/l10n/saju-labels';
import type { SajuView } from '@/core/query/saju-queries';
import type { AsyncState } from '@/design/components/feedback/screen-state';
import { SkeletonBlock } from '@/design/components/feedback/skeleton';
import {
  type BirthHour,
  BirthInfoRow,
  BirthInfoRowSkeleton,
} from '@/design/components/saju/birth-info-row';
import { SkeletonBone } from '@/design/elements/skeleton-bone';
import { AppText } from '@/design/text/app-text';
import { useLineMetrics } from '@/design/text/line-metrics';
import { radii, space } from '@/design/tokens/gen/tokens';

type Schemas = components['schemas'];

const TITLE_SKELETON_WIDTH = '50%';

/**
 * 두 탭의 머리: 호칭과 출생 정보(A118). 프로필에서 읽으며, 읽지 못하면 이 줄만 멈춘 뼈로 둡니다. 화면의 나머지는
 * 그대로입니다.
 */
export function SajuChartHead({
  profile,
  chart,
}: {
  profile: AsyncState<Schemas['Profile']>;
  chart: AsyncState<SajuView<Schemas['Chart']>>;
}) {
  const messages = useMessages();
  const language = useLanguage();
  const { height } = useLineMetrics({ type: 'title' });
  const birth = profile.data?.birth;
  const hour = birth && birthHourOf(birth, chart.data?.response, messages, language);
  return (
    <View style={styles.head}>
      {profile.data ? (
        <AppText type="title" accessibilityRole="header" testID="saju-chart.head.title">
          {messages.sajuChartHeadTitle({ nickname: profile.data.honorific })}
        </AppText>
      ) : (
        <SkeletonBlock>
          <SkeletonBone
            width={TITLE_SKELETON_WIDTH}
            height={height}
            borderRadius={radii.xs}
            isStill={!profile.isFetching}
          />
        </SkeletonBlock>
      )}
      {birth && hour !== undefined ? (
        <BirthInfoRow
          calendar={birthCalendarTag(messages, birth)}
          date={formatDate(language, 'yMd', birth.date)}
          hour={hour}
          gender={genderLabel(messages, birth.gender)}
        />
      ) : (
        <SkeletonBlock>
          <BirthInfoRowSkeleton isStill={!profile.isFetching && !chart.isFetching} />
        </SkeletonBlock>
      )}
    </View>
  );
}

/**
 * 태어난 시간. 모르면 null이고, 아는데 원국을 아직 받지 못했으면 undefined입니다. 시진은 계산 기준(야자시 등)을 따른
 * 원국의 시주에서 읽습니다.
 */
function birthHourOf(
  { time }: Schemas['Birth'],
  chart: Schemas['Chart'] | undefined,
  messages: Messages,
  language: AppLanguage,
): BirthHour | null | undefined {
  if (time.status !== 'known' || !time.value || (chart && isChartTimeUnknown(chart))) return null;
  const branch = chart?.pillars.hour?.branch;
  return (
    branch && {
      glyph: branches[branch].hanja,
      name: messages.birthInfoHour({ branch: branchName(messages, branch) }),
      time: formatBirthClock(language, time.value),
    }
  );
}

const styles = StyleSheet.create({ head: { gap: space.s8 } });
