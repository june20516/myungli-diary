import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import type { ExplainContent, TermOrigin } from '../model/depth-content';
import {
  isEmptyExplanation,
  type TermExplanation,
  termExplanationOf,
} from '../model/term-explanation';

import { useMessages } from '@/core/l10n/messages-context';
import { MissingDictionaryEntry } from '@/core/platform/crash-reporter';
import {
  ExplainSheetBody,
  ExplainSheetSkeleton,
} from '@/design/components/depth/explain-sheet-body';
import {
  type AsyncState,
  failedWithoutValue,
  ScreenState,
} from '@/design/components/feedback/screen-state';
import { ColorPairSheetBody } from '@/design/components/today/color-pair-sheet-body';
import type { GlossaryNames } from '@/features/glossary/model/glossary-names';
import { hasWeighingNote } from '@/features/glossary/model/weighing-shinsal';

type ExplainTerm = Extract<ExplainContent, { kind: 'term' }>;

export interface ExplainSheetProps {
  content: ExplainContent;
  names: AsyncState<GlossaryNames>;
  /** 사전을 다시 받습니다. */
  onRetry: () => unknown;
  /** 사전에 없는 용어를 보고합니다. */
  onMissingTerm: (termId: string) => void;
  onEvidence: (origin: TermOrigin) => void;
  /** 그 태그가 붙은 일기를 모아 봅니다. */
  onTagDiary: (tag: string) => void;
}

/** 풀이 시트(`explain-sheet`). 용어만 사전을 보고, 나머지는 받은 제목과 문장을 그대로 그립니다. */
export function ExplainSheet({ content, ...props }: ExplainSheetProps) {
  if (content.kind === 'term') return <TermSheet term={content} {...props} />;

  const evidenceOf = (origin: TermOrigin | undefined) =>
    origin &&
    (() => {
      props.onEvidence(origin);
    });
  if (content.kind === 'colorPair') {
    return (
      <ColorPairSheetBody
        title={content.title}
        intro={content.intro}
        sections={content.colors.map(({ origin, ...color }) => ({
          ...color,
          onEvidence: evidenceOf(origin),
        }))}
      />
    );
  }
  const { title, body, attachment, attachmentGap, origin } = content;
  return (
    <ExplainSheetBody
      {...{ title, body, attachment, attachmentGap }}
      onEvidence={evidenceOf(origin)}
    />
  );
}

function TermSheet({
  term,
  names,
  onRetry,
  onMissingTerm,
  onEvidence,
  onTagDiary,
}: Omit<ExplainSheetProps, 'content'> & { term: ExplainTerm }) {
  const messages = useMessages();
  const { height } = useWindowDimensions();
  const { termId, origin, head, diaryTag } = term;
  const state = explanationStateOf(term, names);

  const isMissing = state.error instanceof MissingDictionaryEntry;
  useEffect(() => {
    if (isMissing) onMissingTerm(termId);
  }, [isMissing, termId, onMissingTerm]);

  const tagName = diaryTag === undefined ? null : names.data?.valueName('tag', diaryTag);
  const diaryLink =
    diaryTag !== undefined && tagName
      ? {
          label: messages.explainSheetTagDiaryLink({ tag: tagName }),
          onPress: () => {
            onTagDiary(diaryTag);
          },
        }
      : undefined;

  return (
    // 오류는 시트를 가장 높이 펼쳐 놓습니다.
    <View style={[styles.fits, failedWithoutValue(state) && { height }]}>
      <ScreenState
        state={state}
        onRetry={onRetry}
        skeleton={<ExplainSheetSkeleton head={head} titleType="title" />}
        dataWithNotice={(explanation) => (
          <ExplainSheetBody
            {...explanation}
            titleType="title"
            head={head}
            emptyNote={
              isEmptyExplanation(explanation) && !origin
                ? messages.explainSheetTermEmpty
                : undefined
            }
            weighingNote={hasWeighingNote(termId) ? messages.shinsalWeighingNote : undefined}
            onEvidence={
              origin &&
              (() => {
                onEvidence(origin);
              })
            }
            diaryLink={diaryLink}
          />
        )}
      />
    </View>
  );
}

/** 사전에 없는 용어는 받지 못한 것으로 봅니다. */
function explanationStateOf(
  term: ExplainTerm,
  { data: names, ...request }: AsyncState<GlossaryNames>,
): AsyncState<TermExplanation> {
  if (!names) return { ...request, data: undefined };
  const explanation = termExplanationOf(term, names);
  return explanation
    ? { data: explanation, error: null, isFetching: false }
    : {
        data: undefined,
        error: new MissingDictionaryEntry(term.termId),
        isFetching: request.isFetching,
      };
}

const styles = StyleSheet.create({ fits: { flexShrink: 1 } });
