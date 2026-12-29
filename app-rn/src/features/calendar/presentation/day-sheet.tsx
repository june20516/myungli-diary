import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { isCalendarOutOfRange } from '../data/calendar-repository';
import { SCORE_ITEM_CATEGORY, scoreItemTermId } from '../model/score-rules';

import { appErrorOf } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import { type CalendarDate, partsOfDate } from '@/core/clock/calendar-date';
import { formatDate } from '@/core/l10n/date-format';
import type { AppLanguage, Messages } from '@/core/l10n/messages';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import { errorMessage } from '@/core/l10n/problem-messages';
import { dayKindName } from '@/core/l10n/saju-labels';
import { PrimaryButton, primaryButtonHeights } from '@/design/components/action/primary-button';
import {
  EventListEmpty,
  EventListFailed,
  EventListRow,
  EventListSkeleton,
} from '@/design/components/calendar/event-row';
import {
  FortuneVerdict,
  FortuneVerdictSkeleton,
} from '@/design/components/calendar/fortune-verdict';
import { DiaryEntries } from '@/design/components/diary/diary-entries';
import type { AsyncState } from '@/design/components/feedback/screen-state';
import {
  SectionAction,
  SectionHeader,
  sectionHeader,
} from '@/design/components/frame/section-header';
import { SHEET_HEADING_TOP_GAP, useSheetHeading } from '@/design/components/frame/sheet-heading';
import { SheetScreenState } from '@/design/components/frame/sheet-screen-state';
import { SheetScrollView } from '@/design/components/frame/sheet-scroll-view';
import { scoreItemGlyphs } from '@/design/components/sentence/hanja-glyphs';
import { DayKindTag, HanjaTag, HanjaTagSkeleton } from '@/design/components/sentence/hanja-tag';
import { DateHeader, DateHeaderSkeleton } from '@/design/components/today/date-header';
import { SkeletonBone } from '@/design/elements/skeleton-bone';
import { radii } from '@/design/tokens/gen/tokens';
import type { ExplainContent } from '@/features/depth/model/depth-content';
import { diaryWriteEntryOf } from '@/features/diary/model/diary-list';
import type { ReportDictionaryGaps } from '@/features/glossary/application/dictionary-gaps';
import type { GlossaryNames } from '@/features/glossary/model/glossary-names';

type Schemas = components['schemas'];
type CalendarDay = Schemas['CalendarDay'];
type Schedule = Schemas['Schedule'];

/** 그날 시트에서 여는 화면과 시트. */
export interface DaySheetExits {
  readonly explain: (content: ExplainContent) => Promise<unknown>;
  readonly addEvent: () => void;
  readonly editEvent: (schedule: Schedule) => void;
  readonly writeDiary: () => void;
  readonly viewDiary: (id: string) => void;
}

interface SectionProps {
  names: AsyncState<GlossaryNames>;
  schedules: AsyncState<readonly Schedule[]>;
  onRetrySchedules: () => void;
  /** 그날의 일기. 받는 동안은 undefined이고, 앞날이면 null로 구역째 없습니다(D49). */
  diaries: readonly Schemas['DiarySummary'][] | undefined | null;
  onDictionaryGaps: ReportDictionaryGaps;
  exits: DaySheetExits;
}

/** 그날 시트(`day-sheet`, V85, V86): 날짜 머리와 날의 성격, 길흉판정, 일정, 일기. */
export function DaySheet({
  date,
  day,
  onRetry,
  ...sections
}: SectionProps & {
  date: CalendarDate;
  /** 달 길흉의 그 날. */
  day: AsyncState<CalendarDay>;
  onRetry: () => unknown;
}) {
  return (
    <SheetScreenState
      state={day}
      // 범위 밖 달은 다시 받아도 같은 답입니다(A44).
      onRetry={isCalendarOutOfRange(day.error) ? undefined : onRetry}
      skeleton={<DaySheetSkeleton date={date} hasDiaries={sections.diaries !== null} />}
      dataWithNotice={(received, notice) => (
        <SheetScrollView testID="day-sheet.scroll">
          {notice}
          <DateHeading date={date} day={received} explain={sections.exits.explain} />
          <VerdictSection day={received} {...sections} />
          <ScheduleSection {...sections} />
          {sections.diaries !== null && (
            <DiarySection date={date} diaries={sections.diaries} exits={sections.exits} />
          )}
        </SheetScrollView>
      )}
    />
  );
}

/** 날짜와 음력, 오른쪽 끝에 뜻 시트를 여는 날의 성격(V109). */
function DateHeading({
  date,
  day: { lunar, dayKind },
  explain,
}: {
  date: CalendarDate;
  day: CalendarDay;
  explain: DaySheetExits['explain'];
}) {
  const messages = useMessages();
  const language = useLanguage();
  const heading = useSheetHeading();
  const tag = {
    kind: dayKind,
    label: dayKindName(messages, dayKind),
    variant: 'emphasis',
  } as const;
  const lunarText = lunar.isLeapMonth ? messages.daySheetDateLunarLeap : messages.daySheetDateLunar;
  return (
    <View style={styles.heading}>
      <DateHeader
        headingRef={heading}
        solar={solarTextOf(date, messages, language)}
        lunar={lunarText({ month: lunar.month, day: lunar.day })}
        trailing={
          <View testID="day-sheet.character.label" style={styles.character}>
            <DayKindTag
              {...tag}
              onPress={() =>
                explain({
                  ...{ kind: 'term', termId: `day_kind.${dayKind}` },
                  head: <DayKindTag {...tag} />,
                })
              }
            />
          </View>
        }
      />
    </View>
  );
}

/** 길흉판정. 사전을 받지 못하면 내역의 이름을 몰라 막대와 이름만 그립니다. */
function VerdictSection({
  day,
  names: { data: names, isFetching },
  onDictionaryGaps,
  exits,
}: { day: CalendarDay } & Pick<SectionProps, 'names' | 'onDictionaryGaps' | 'exits'>) {
  const { daySheetVerdictTitle } = useMessages();
  /** 태그의 이름은 풀이하는 용어의 이름입니다. */
  const nameOf = (id: string) => {
    const termId = scoreItemTermId(id);
    return (termId !== null && names?.nameOf(termId)) || undefined;
  };
  const meaningOf = (id: string) => {
    const meaning = names?.valueName(SCORE_ITEM_CATEGORY, id) ?? undefined;
    return meaning === nameOf(id) ? undefined : meaning;
  };
  /** 줄을 그리지 못한 까닭이 된 용어. 용어의 이름은 있는데 한자를 모르면 점수 항목입니다. */
  const missingTermOf = (id: string) =>
    (nameOf(id) === undefined && scoreItemTermId(id)) || `${SCORE_ITEM_CATEGORY}.${id}`;

  return (
    <Section title={daySheetVerdictTitle} titleSlotId="day-sheet.verdict.title">
      {!names && isFetching ? (
        <FortuneVerdictSkeleton />
      ) : (
        <FortuneVerdict
          score={day.score}
          items={names && day.scoreItems}
          nameOf={nameOf}
          meaningOf={meaningOf}
          onItemPress={async ({ id }) => {
            const [termId, glyph, label] = [
              scoreItemTermId(id),
              scoreItemGlyphs.get(id),
              nameOf(id),
            ];
            if (termId === null || glyph === undefined || label === undefined) return;
            await exits.explain({
              ...{ kind: 'term', termId },
              head: <HanjaTag glyph={glyph} label={label} />,
            });
          }}
          onUnrenderable={(ids) => {
            onDictionaryGaps(ids.map(missingTermOf));
          }}
        />
      )}
    </Section>
  );
}

function ScheduleSection({
  schedules,
  onRetrySchedules,
  exits,
}: Pick<SectionProps, 'schedules' | 'onRetrySchedules' | 'exits'>) {
  const { todayEventTitle, daySheetEventAdd } = useMessages();
  return (
    <Section
      title={todayEventTitle}
      titleSlotId="day-sheet.event.title"
      trailing={
        <SectionAction
          icon="plus"
          label={daySheetEventAdd}
          slotId="day-sheet.event.add"
          onPress={exits.addEvent}
        />
      }
    >
      <ScheduleList state={schedules} onRetry={onRetrySchedules} onOpen={exits.editEvent} />
    </Section>
  );
}

function ScheduleList({
  state: { data: schedules, error, isFetching },
  onRetry,
  onOpen,
}: {
  state: AsyncState<readonly Schedule[]>;
  onRetry: () => void;
  onOpen: (schedule: Schedule) => void;
}) {
  const messages = useMessages();
  if (!schedules && isFetching) return <EventListSkeleton />;
  if (!schedules) {
    return (
      <EventListFailed
        message={errorMessage(messages, appErrorOf(error))}
        retryLabel={messages.actionRetry}
        onRetry={onRetry}
      />
    );
  }
  if (schedules.length === 0) {
    return <EventListEmpty message={messages.daySheetEventEmpty} testID="day-sheet.event.empty" />;
  }
  return schedules.map((schedule, index) => (
    <EventListRow
      key={schedule.id}
      time={schedule.allDay ? undefined : schedule.time}
      title={schedule.title}
      memo={schedule.memo}
      showsDivider={index < schedules.length - 1}
      onPress={() => {
        onOpen(schedule);
      }}
    />
  ));
}

/** 일기를 쓰는 입구에 따른 버튼 문구. 다 채운 날은 누를 수 없습니다(D83 ②). */
const writeLabels = {
  first: (messages: Messages, date: string) => messages.daySheetDiaryWriteCta({ date }),
  more: (messages: Messages, date: string) => messages.daySheetDiaryWriteCtaWritten({ date }),
  full: (messages: Messages) => messages.daySheetDiaryWriteCtaFull,
} as const;

/** 그날의 일기와 쓰기 버튼(D49, A69). */
function DiarySection({
  date,
  diaries,
  exits,
}: {
  date: CalendarDate;
  diaries: readonly Schemas['DiarySummary'][] | undefined;
  exits: DaySheetExits;
}) {
  const messages = useMessages();
  const dateText = formatDate(useLanguage(), 'MMMMd', partsOfDate(date));
  const entry = diaryWriteEntryOf(diaries?.length ?? 0);
  return (
    <Section title={messages.daySheetDiaryOpen} titleSlotId="day-sheet.diary.open">
      {diaries ? (
        <>
          {diaries.length > 0 && (
            <View style={styles.entries}>
              <DiaryEntries
                surface="plain"
                entries={diaries.map(({ id, createdAt, excerpt }) => ({
                  ...{ id, createdAt, excerpt },
                  onPress: () => {
                    exits.viewDiary(id);
                  },
                }))}
              />
            </View>
          )}
          <PrimaryButton
            label={writeLabels[entry](messages, dateText)}
            onPress={entry === 'full' ? undefined : exits.writeDiary}
            testID="day-sheet.diary.write-cta"
          />
        </>
      ) : (
        <WriteButtonSkeleton />
      )}
    </Section>
  );
}

/** 배치는 받은 뒤와 같습니다(V66). 기기가 아는 날짜와 구역 제목은 바로 보입니다. */
function DaySheetSkeleton({ date, hasDiaries }: { date: CalendarDate; hasDiaries: boolean }) {
  const messages = useMessages();
  const language = useLanguage();
  return (
    <SheetScrollView>
      <View style={styles.heading}>
        <DateHeaderSkeleton
          solar={solarTextOf(date, messages, language)}
          trailing={<HanjaTagSkeleton index={2} />}
        />
      </View>
      <Section title={messages.daySheetVerdictTitle}>
        <FortuneVerdictSkeleton index={3} />
      </Section>
      <Section title={messages.todayEventTitle}>
        <EventListSkeleton index={6} />
      </Section>
      {hasDiaries && (
        <Section title={messages.daySheetDiaryOpen}>
          <WriteButtonSkeleton />
        </Section>
      )}
    </SheetScrollView>
  );
}

/** 일기가 없는 날(가장 흔한 답)과 높이가 같습니다. */
const WriteButtonSkeleton = () => (
  <SkeletonBone height={primaryButtonHeights.regular} borderRadius={radii.md} />
);

const Section = ({
  children,
  ...header
}: Parameters<typeof SectionHeader>[0] & { children: ReactNode }) => (
  <View style={styles.section}>
    <SectionHeader {...header} />
    <View style={styles.content}>{children}</View>
  </View>
);

const solarTextOf = (date: CalendarDate, messages: Messages, language: AppLanguage): string =>
  messages.daySheetDateSolar({ date: formatDate(language, 'MMMMEEEEd', partsOfDate(date)) });

const styles = StyleSheet.create({
  heading: { marginTop: SHEET_HEADING_TOP_GAP },
  character: { maxWidth: '100%' },
  section: { marginTop: sectionHeader.sectionGap },
  content: { marginTop: sectionHeader.contentGap },
  entries: { marginBottom: sectionHeader.contentGap },
});
