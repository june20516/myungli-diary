import { type Ref, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useRevealInScroll } from '../../elements/input-scroll-view';
import { InputTapRegion } from '../../elements/keyboard-dismiss';
import { haptics } from '../../interaction/haptics';
import type { ViewHandle } from '../../interaction/ink-pressable';
import { patterns } from '../../interaction/patterns';
import { AppTextInput, type TextInputHandle } from '../../text/app-text-input';
import { SeepPresence } from '../feedback/seep-presence';
import type { HanjaTagProps } from '../sentence/hanja-tag';

import { DateSeal, DiaryPaper, diaryPaper, PaperTags } from './diary-paper';
import { DiaryQuestion, type DiaryQuestionProps } from './diary-question';

import type { components } from '@/core/api/gen/schema';
import { isBlankText, plainTextOf } from '@/core/api/rendered-text';
import type { CalendarDate } from '@/core/clock/calendar-date';
import type { SlotId } from '@/core/ia/ia';

/** 본문 칸의 줄 수와 글자 수(계약 `DiaryInput.body`의 `maxLength`). */
export const diaryBody = { minLines: 8, maxLength: 10_000 } as const;

export interface DiaryEditorHandle {
  /**
   * 저장이 끝난 종이의 움직임(`motion.saveSequence`): 도장 자리로 스크롤, 도장과 진동, 대표 태그 스밈. 끝나면
   * 완료됩니다. 단추의 숨쉬기와 토스트는 화면이 합니다.
   */
  playSaveSequence: (tags: readonly HanjaTagProps[]) => Promise<void>;
}

/**
 * 일기를 쓰고 고치는 종이(`diary-editor`의 `edit`). 날짜는 종이 위 `DateBlock`이 보입니다.
 *
 * `InputScrollView` 안에 놓습니다. 글은 입력 칸이 갖고, 바뀔 때마다 `onChangeBody`로 알립니다.
 */
export function DiaryEditor({
  date,
  initialBody = '',
  onChangeBody,
  onFocusChange,
  placeholder,
  question,
  bodySlotId,
  inputRef,
  ref,
  ...questionProps
}: {
  date: CalendarDate;
  initialBody?: string;
  onChangeBody?: (body: string) => void;
  /** 본문 칸이 초점을 얻거나 잃었습니다. */
  onFocusChange?: (isFocused: boolean) => void;
  /** 빈 본문의 안내이자 본문 칸의 스크린리더 이름. */
  placeholder: string;
  /** 없으면 질문 자리를 그리지 않습니다. 뗀 상태에서도 다시 붙일 질문을 줍니다. */
  question?: components['schemas']['RenderedText'] | undefined;
  bodySlotId?: SlotId;
  inputRef?: Ref<TextInputHandle>;
  ref?: Ref<DiaryEditorHandle>;
} & Omit<DiaryQuestionProps, 'text'>) {
  const reveal = useRevealInScroll();
  const sealRoom = useRef<ViewHandle>(null);
  const [isStamped, setIsStamped] = useState(false);
  const [tags, setTags] = useState<readonly HanjaTagProps[]>([]);

  useImperativeHandle(
    ref,
    () => ({
      async playSaveSequence(savedTags) {
        if (sealRoom.current) await reveal(sealRoom.current);
        setIsStamped(true);
        haptics.light();
        await wait(patterns.sealStamp.duration);
        setTags(savedTags);
        await wait(patterns.appearSeep.duration);
      },
    }),
    [reveal],
  );

  return (
    <View>
      <DiaryPaper sealRef={sealRoom} seal={isStamped && <DateSeal date={date} isStamping />}>
        {question && !isBlankText(question) && (
          <View style={styles.question}>
            <DiaryQuestion {...questionProps} text={plainTextOf(question).trim()} />
          </View>
        )}
        <InputTapRegion>
          <AppTextInput
            {...(inputRef && { ref: inputRef })}
            type="sentenceBody"
            multiline
            minLines={diaryBody.minLines}
            maxLength={diaryBody.maxLength}
            defaultValue={initialBody}
            onChangeText={onChangeBody}
            onFocus={() => onFocusChange?.(true)}
            onBlur={() => onFocusChange?.(false)}
            placeholder={placeholder}
            accessibilityLabel={placeholder}
            testID={bodySlotId}
          />
        </InputTapRegion>
      </DiaryPaper>
      <SeepPresence present={tags.length > 0} style={styles.tags}>
        <PaperTags tags={tags} />
      </SeepPresence>
    </View>
  );
}

const wait = (duration: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, duration);
  });

const styles = StyleSheet.create({
  question: { marginBottom: diaryPaper.question.marginBottom },
  tags: { marginTop: diaryPaper.tags.marginTop },
});
