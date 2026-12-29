import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { space } from '../../tokens/gen/tokens';
import { SkeletonTextLines } from '../feedback/skeleton';
import { SHEET_HEADING_TOP_GAP, SheetHeading } from '../frame/sheet-heading';
import { SheetScrollView } from '../frame/sheet-scroll-view';
import { EvidenceHeadRow, PageLink } from '../sentence/depth-link';
import { SentenceBlock, SentenceSkeleton } from '../sentence/sentence-block';

import { WeighingNote } from './weighing-note';

import type { components } from '@/core/api/gen/schema';

type RenderedText = components['schemas']['RenderedText'];

/** 풀이 시트의 간격(`explain-sheet`와 `term-token` `explainSheet`). */
export const explainSheet = {
  /** 제목과 첫 문장 사이. */
  titleGap: space.s8,
  /** 문장과 문장 사이, 문장과 그 아래 붙인 것 사이. */
  bodyGap: space.s12,
  emptyNoteGap: space.s12,
  diaryLinkGap: space.s16,
} as const;

/** 제목의 글자. 용어 풀이는 용어 이름이 시트의 주인공이라 `title`입니다. */
export type ExplainTitleType = 'subtitle' | 'title';

export interface ExplainSheetBodyProps {
  /** 누른 항목의 이름. 근거 진입점을 읽을 때도 씁니다. */
  title: string;
  titleType?: ExplainTitleType;
  /** 제목과 한자 대신 놓는 태그. */
  head?: ReactNode;
  hanja?: string | null;
  /** 용어의 뜻. */
  meaning?: RenderedText | null;
  /** 뜻이 아닌 본문(행운 칩, 덕일의 문장). */
  body?: RenderedText;
  /** 뜻도 이유도 근거도 없는 용어의 안내(V123). 있으면 근거 진입점을 그리지 않습니다. */
  emptyNote?: string | undefined;
  /** 흉한 신살의 뜻 아래에 두는 마무리 한 줄. 뜻이 없으면 그리지 않습니다. */
  weighingNote?: string | undefined;
  /** 오늘 그런 이유. 오늘 화면에서 열었을 때만 있습니다. */
  todayReason?: RenderedText | null;
  /** 본문 아래에 붙이는 것. */
  attachment?: ReactNode;
  attachmentGap?: number | undefined;
  onEvidence?: (() => void) | undefined;
  /** 그 태그가 붙은 일기를 모아 보는 링크. 대표 태그의 뜻 시트에만 있습니다. */
  diaryLink?: { readonly label: string; readonly onPress: () => void } | undefined;
}

/** 풀이 시트의 내용(`explain-sheet`). 값이 없는 자리는 그리지 않습니다. */
export function ExplainSheetBody({
  title,
  titleType = 'subtitle',
  head,
  hanja,
  meaning,
  body,
  emptyNote,
  weighingNote,
  todayReason,
  attachment,
  attachmentGap = explainSheet.bodyGap,
  onEvidence,
  diaryLink,
}: ExplainSheetBodyProps) {
  const { colors } = useTheme();
  const reasonGap = meaning || body ? explainSheet.bodyGap : explainSheet.titleGap;
  return (
    <SheetScrollView>
      <EvidenceHeadRow
        head={
          head ? (
            <SheetHeading label={title}>
              <View style={styles.head}>{head}</View>
            </SheetHeading>
          ) : (
            <Title {...{ title, hanja }} type={titleType} />
          )
        }
        {...(!head && { headLine: { type: titleType } })}
        link={
          onEvidence && emptyNote === undefined
            ? { subject: title, onPress: onEvidence }
            : undefined
        }
        linkTop={SHEET_HEADING_TOP_GAP}
      />
      {emptyNote !== undefined && (
        <AppText
          testID="explain-sheet.empty-note"
          type="bodyUi"
          color={colors.textSecondary}
          style={styles.emptyNote}
        >
          {emptyNote}
        </AppText>
      )}
      {meaning && (
        <View style={styles.firstSentence}>
          <SentenceBlock variant="body" text={meaning} slotId="explain-sheet.term.meaning" />
        </View>
      )}
      {meaning && weighingNote !== undefined && <WeighingNote text={weighingNote} />}
      {body && (
        <View style={styles.firstSentence}>
          <SentenceBlock variant="body" text={body} />
        </View>
      )}
      {todayReason && (
        <View style={{ marginTop: reasonGap }}>
          <SentenceBlock variant="body" text={todayReason} slotId="explain-sheet.today.reason" />
        </View>
      )}
      {attachment && <View style={{ marginTop: attachmentGap }}>{attachment}</View>}
      {diaryLink && (
        <PageLink
          {...diaryLink}
          marginTop={explainSheet.diaryLinkGap}
          testID="explain-sheet.tag.diary-link"
        />
      )}
    </SheetScrollView>
  );
}

/** 제목과 한자를 한 번에 읽습니다. 한자가 그 줄에 들어가지 않으면 통째로 다음 줄로 갑니다. */
function Title({
  title,
  type,
  hanja,
}: {
  title: string;
  type: ExplainTitleType;
  hanja: string | null | undefined;
}) {
  const theme = useTheme();
  const { fontSize, fontWeight, letterSpacing, lineHeight } = theme.type.captionMd;
  if (!hanja) {
    return (
      <SheetHeading>
        <AppText type={type}>{title}</AppText>
      </SheetHeading>
    );
  }
  return (
    <SheetHeading label={`${title} ${hanja}`}>
      <View style={styles.title}>
        <AppText type={type} style={styles.name}>
          {title}
        </AppText>
        {/* `caption.md`에서 글꼴만 한자 글꼴로 바꿉니다. */}
        <AppText
          testID="explain-sheet.hanja"
          type="hanjaPillar"
          size={fontSize}
          lineRatio={lineHeight / fontSize}
          weight={fontWeight}
          color={theme.colors.textSecondary}
          style={{ letterSpacing }}
        >
          {hanja}
        </AppText>
      </View>
    </SheetHeading>
  );
}

/** 사전을 받는 동안의 뼈. 이미 아는 태그는 그대로 보입니다. */
export function ExplainSheetSkeleton({
  head,
  titleType = 'subtitle',
}: Pick<ExplainSheetBodyProps, 'head' | 'titleType'>) {
  // `SheetHeading`은 시트의 첫 초점을 가져가므로 뼈에 쓰지 않습니다.
  return (
    <View>
      <View style={styles.boneHead}>
        {head ? <View style={styles.head}>{head}</View> : <SkeletonTextLines type={titleType} />}
      </View>
      <SentenceSkeleton variant="body" index={1} />
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row' },
  title: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', columnGap: space.s8 },
  name: { maxWidth: '100%' },
  emptyNote: { marginTop: explainSheet.emptyNoteGap },
  firstSentence: { marginTop: explainSheet.titleGap },
  boneHead: { marginTop: SHEET_HEADING_TOP_GAP, marginBottom: explainSheet.titleGap },
});
