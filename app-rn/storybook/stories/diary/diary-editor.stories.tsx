import { useRef, useState } from 'react';
import { View } from 'react-native';

import { Box, noop, story } from '../../story';

import { calendarDate } from '@/core/clock/calendar-date';
import { PrimaryButton } from '@/design/components/action/primary-button';
import { DiaryEditor, type DiaryEditorHandle } from '@/design/components/diary/diary-editor';
import { DiaryPage } from '@/design/components/diary/diary-page';
import { DraftIndicator } from '@/design/components/diary/draft-indicator';
import { InputScrollView } from '@/design/elements/input-scroll-view';

export default { title: '일기/diary-editor' };

const gwiin = { glyph: '貴', label: '천을귀인', onPress: noop };
const date = calendarDate(2026, 10, 13);

/** 질문 바꾸기 후보. */
const questions = [
  '오늘 눈길이 갔던 사람이나 장면을 하나 적어 볼까요?',
  '오늘 들은 말 중에 기억에 남는 게 있나요?',
  '오늘 마음이 잘 맞았던 대화가 있었다면 적어 볼까요?',
];

function Editor() {
  const editor = useRef<DiaryEditorHandle>(null);
  const [index, setIndex] = useState(0);
  const [isDetached, setIsDetached] = useState(false);
  return (
    <InputScrollView>
      <View style={{ gap: 16 }}>
        <DraftIndicator state="local" label="기기에 저장됨" />
        <DiaryEditor
          ref={editor}
          date={date}
          placeholder="오늘 있었던 일을 적어 보세요"
          question={{ segments: [{ text: questions[index] ?? '' }] }}
          isDetached={isDetached}
          onSwap={
            isDetached
              ? undefined
              : () => {
                  setIndex((index + 1) % questions.length);
                }
          }
          onDetach={() => {
            setIsDetached(true);
          }}
          onAttach={() => {
            setIsDetached(false);
            setIndex(0);
          }}
        />
        <PrimaryButton
          variant="quiet"
          label="저장 순간"
          onPress={() => {
            void editor.current?.playSaveSequence([gwiin]);
          }}
        />
      </View>
    </InputScrollView>
  );
}

export const Edit = story('edit + 저장 순간', () => (
  <View style={{ flex: 1, width: 360 }}>
    <Editor />
  </View>
));

export const Written = story('view', () => (
  <Box>
    <DiaryPage
      date={date}
      body="회의에서 먼저 말을 꺼냈더니 생각보다 반응이 좋았다."
      tags={[gwiin]}
    />
  </Box>
));
