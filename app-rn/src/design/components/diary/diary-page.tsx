import { StyleSheet, View } from 'react-native';

import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { space } from '../../tokens/gen/tokens';
import type { HanjaTagProps } from '../sentence/hanja-tag';

import { DateSeal, DiaryPaper, diaryPaper, PaperTags, Quote } from './diary-paper';

import type { components } from '@/core/api/gen/schema';
import { isBlankText, plainTextOf } from '@/core/api/rendered-text';
import { type CalendarDate, partsOfDate } from '@/core/clock/calendar-date';
import type { SlotId } from '@/core/ia/ia';
import { formatDate } from '@/core/l10n/date-format';
import { useLanguage } from '@/core/l10n/messages-context';

/** 쓴 일기를 보는 종이(`diary-editor`의 `view`). 도장이 찍혀 있고 아래에 대표 태그가 있습니다. */
export function DiaryPage({
  date,
  body,
  question,
  tags = [],
  questionSlotId,
  bodySlotId,
}: {
  date: CalendarDate;
  body: string;
  /** 그 일기를 쓸 때의 질문. */
  question?: components['schemas']['RenderedText'] | undefined;
  tags?: readonly HanjaTagProps[];
  questionSlotId?: SlotId;
  bodySlotId?: SlotId;
}) {
  const { colors } = useTheme();
  return (
    <View>
      <DiaryPaper seal={<DateSeal date={date} />}>
        <AppText type="captionMd" color={colors.textSecondary} style={styles.date}>
          {formatDate(useLanguage(), 'yMMMMEEEEd', partsOfDate(date))}
        </AppText>
        {question && !isBlankText(question) && (
          <View style={styles.question}>
            <Quote>
              <AppText
                type="sentenceBody"
                size={diaryPaper.question.size}
                color={colors.textSecondary}
                testID={questionSlotId}
              >
                {plainTextOf(question).trim()}
              </AppText>
            </Quote>
          </View>
        )}
        <AppText type="sentenceBody" selectable testID={bodySlotId}>
          {body}
        </AppText>
      </DiaryPaper>
      {tags.length > 0 && (
        <View style={styles.tags}>
          <PaperTags tags={tags} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  date: { marginBottom: space.s12 },
  question: { marginBottom: diaryPaper.question.marginBottom },
  tags: { marginTop: diaryPaper.tags.marginTop },
});
