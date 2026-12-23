import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import type { DiaryPages, NextPage } from '../application/use-diary-pages';
import { type DiaryGroup, groupDiariesByDate } from '../model/diary-list';

import { dayKindTagOf, diaryTagsOf, type Explain } from './diary-tags';

import type { components } from '@/core/api/gen/schema';
import {
  type CalendarDate,
  type CalendarMonth,
  firstDayOf,
  monthOf,
  partsOfDate,
} from '@/core/clock/calendar-date';
import { formatDate } from '@/core/l10n/date-format';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import { PrimaryButton } from '@/design/components/action/primary-button';
import {
  DiaryDayGroup,
  DiaryMonthHeader,
  DiaryRow,
  DiaryRowSkeleton,
} from '@/design/components/diary/diary-row';
import { useLoadMore } from '@/design/interaction/use-load-more';
import { space } from '@/design/tokens/gen/tokens';
import type { CalendarMonths } from '@/features/calendar/application/calendar-query';
import type { GlossaryNames } from '@/features/glossary/model/glossary-names';

type DayKind = components['schemas']['DayKind'];

/** 하루 줄이 함께 쓰는 것들. */
export interface DiaryDayContext {
  /** 받기 전이면 태그를 그리지 않습니다. */
  names: GlossaryNames | undefined;
  /** 날의 성격을 기록하지 않은 옛 일기만 달 길흉에서 찾습니다(A89, D96). */
  calendar: CalendarMonths;
  /** 모아 보는 태그. 화면 위에 이름과 뜻이 있어 줄에서는 뺍니다(D113 ①). */
  hiddenTag?: string;
  explain: Explain;
  onOpen: (diaryId: string) => void;
}

/** 일기 목록과 태그 모아보기의 본문. 달마다 머리를 두고, 날마다 한 줄입니다(A72). */
export function DiaryDays({
  pages,
  nextPage,
  onLoadMore,
  notice,
  bottomInset,
  ...context
}: DiaryDayContext & {
  pages: DiaryPages;
  nextPage: NextPage;
  onLoadMore: () => void;
  /** 목록과 함께 스크롤되는 배너. */
  notice: ReactNode;
  bottomInset: number;
}) {
  const { actionRetry } = useMessages();
  const days = groupDiariesByDate(pages.pages.flatMap(({ items }) => items));
  const months = days.map(([first]) => monthOf(first.date as CalendarDate));
  return (
    <FlatList
      {...useLoadMore(nextPage === 'ready', onLoadMore)}
      testID="diary-days"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.content, { paddingBottom: bottomInset }]}
      data={days}
      keyExtractor={([first]) => first.id}
      ListHeaderComponent={<>{notice}</>}
      renderItem={({ item, index }) => {
        const month = months[index];
        return (
          <>
            {month !== undefined && month !== months[index - 1] && (
              <MonthHeader month={month} isFirst={index === 0} />
            )}
            <DiaryDay
              {...context}
              diaries={item}
              isLast={index === days.length - 1 && nextPage === 'none'}
            />
          </>
        );
      }}
      ListFooterComponent={
        <>
          {nextPage === 'loading' && <DiaryRowSkeleton />}
          {nextPage === 'failed' && (
            <PrimaryButton variant="quiet" label={actionRetry} onPress={onLoadMore} />
          )}
        </>
      }
    />
  );
}

const MonthHeader = ({ month, isFirst }: { month: CalendarMonth; isFirst: boolean }) => (
  <View style={[styles.month, !isFirst && styles.nextMonth]}>
    <DiaryMonthHeader label={formatDate(useLanguage(), 'yMMMM', partsOfDate(firstDayOf(month)))} />
  </View>
);

interface DayProps extends Omit<DiaryDayContext, 'calendar'> {
  /** 같은 날의 일기들. 쓴 순서입니다. */
  diaries: DiaryGroup;
  isLast: boolean;
}

function DiaryDay({ calendar, ...props }: DayProps & Pick<DiaryDayContext, 'calendar'>) {
  const recorded = props.diaries.find(({ dayKind }) => dayKind)?.dayKind;
  return recorded ? (
    <DiaryDayRow {...props} dayKind={recorded} />
  ) : (
    <UnrecordedDay {...props} calendar={calendar} />
  );
}

/** 날의 성격을 기록하기 전에 쓴 날. 달 길흉에서 찾고, 받지 못하면 성격 없이 그립니다. */
function UnrecordedDay({ calendar, ...props }: DayProps & Pick<DiaryDayContext, 'calendar'>) {
  const { date } = props.diaries[0];
  const { data, isFetching } = useQuery(calendar.optionsOf(monthOf(date as CalendarDate)));
  const found = data?.response.days.find((day) => day.date === date)?.dayKind;
  return <DiaryDayRow {...props} dayKind={!data && isFetching ? 'loading' : found} />;
}

function DiaryDayRow({
  diaries,
  isLast,
  dayKind,
  names,
  hiddenTag,
  explain,
  onOpen,
}: DayProps & { dayKind: DayKind | 'loading' | undefined }) {
  const messages = useMessages();
  const [first] = diaries;
  const day = {
    date: first.date as CalendarDate,
    dayKind:
      dayKind === undefined || dayKind === 'loading'
        ? dayKind
        : dayKindTagOf(dayKind, messages, explain),
    // 태그는 날짜에 붙어 그날 일기 모두에 같습니다(D83 ①, D115).
    tags: diaryTagsOf(
      first.allTags.filter(({ key }) => key !== hiddenTag),
      names,
      explain,
    ),
    isLast,
  };
  const entries = diaries.map(({ id, createdAt, excerpt }) => ({
    ...{ id, createdAt, excerpt },
    onPress: () => {
      onOpen(id);
    },
  }));
  return diaries.length > 1 ? (
    <DiaryDayGroup {...day} entries={entries} />
  ) : (
    <DiaryRow
      {...day}
      excerpt={first.excerpt}
      onPress={() => {
        onOpen(first.id);
      }}
    />
  );
}

/** 첫 쪽을 받는 동안의 자리. */
export const DiaryDaysSkeleton = () => (
  <View style={styles.content}>
    {[0, 4, 8].map((index) => (
      <DiaryRowSkeleton key={index} index={index} />
    ))}
  </View>
);

const styles = StyleSheet.create({
  content: { paddingHorizontal: space.s20, paddingTop: space.s8 },
  month: { marginBottom: space.s12 },
  nextMonth: { marginTop: space.s12 },
});
