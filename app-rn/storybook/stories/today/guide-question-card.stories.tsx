import { useState } from 'react';

import { Box, noop, story } from '../../story';

import { guideQuestion } from './sample';

import {
  GuideQuestionCard,
  type GuideQuestionState,
} from '@/design/components/today/guide-question-card';

export default { title: '오늘/guide-question-card/GuideQuestionCard' };

/** `full`은 그날 일기를 다 채워 버튼이 꺼진 모양입니다(D83 ②). */
const actionLabels: Record<GuideQuestionState, string> = {
  before: '일기 쓰기',
  after: '새 일기 쓰기',
  full: '오늘은 충분히 썼어요',
};

const Card = ({ state, onAction = noop }: { state: GuideQuestionState; onAction?: () => void }) => (
  <Box>
    <GuideQuestionCard
      state={state}
      eyebrow="오늘의 질문"
      question={guideQuestion}
      actionLabel={actionLabels[state]}
      onAction={onAction}
    />
  </Box>
);

/** 누를 때마다 쓰기 전과 뒤를 오가며 도장이 찍힙니다. */
function Toggling() {
  const [state, setState] = useState<GuideQuestionState>('before');
  return (
    <Card
      state={state}
      onAction={() => {
        setState(state === 'before' ? 'after' : 'before');
      }}
    />
  );
}

export const Before = story('before', () => <Card state="before" />);
export const After = story('after', () => <Card state="after" />);
export const Full = story('full(그날 일기 다 채움)', () => <Card state="full" />);
export const Stamping = story('누르면 상태가 바뀜(도장 찍힘)', () => <Toggling />);
