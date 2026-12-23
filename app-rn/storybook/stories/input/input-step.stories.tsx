import { type ReactNode, useState } from 'react';

import { Box, noop, story } from '../../story';

import { CitySearchDemo } from './city-search-demo';

import { InputStep, type InputStepProps, StepNote } from '@/design/components/input/input-step';
import { TextField } from '@/design/components/input/text-field';
import { PageLink } from '@/design/components/sentence/depth-link';

export default { title: '입력/input-step' };

/** 높이를 정해야 내용이 스크롤되고 버튼이 아래에 붙습니다. */
const Page = ({ children }: { children: ReactNode }) => <Box height={560}>{children}</Box>;

function NameStep(props: Pick<InputStepProps, 'progress' | 'error' | 'action'>) {
  const [name, setName] = useState('');
  return (
    <Page>
      <InputStep
        screenId="onboard-call"
        question="뭐라고 부르면 될까요?"
        help="실명이 아니어도 괜찮아요."
        {...props}
      >
        <TextField
          label="호칭"
          placeholder="예: 달"
          maxLength={10}
          value={name}
          onChangeText={setName}
        />
      </InputStep>
    </Page>
  );
}

const CityStep = ({ preface }: { preface?: ReactNode }) => (
  <Page>
    <InputStep
      screenId="birthplace"
      progress={{ step: 5, stepCount: 5 }}
      question="어디서 태어났나요?"
      preface={preface}
      help="태어난 곳의 시간대로 계산해요."
    >
      <CitySearchDemo />
    </InputStep>
  </Page>
);

const progress = { step: 2, stepCount: 4 };
const next = { label: '다음', onPress: noop };

export const Valid = story('onboarding(valid)', () => (
  <NameStep progress={progress} action={next} />
));
export const OutOfRange = story('onboarding(out-of-range)', () => (
  <NameStep progress={progress} action={next} error="지원하는 범위를 벗어났어요." />
));
export const Standalone = story('standalone', () => <NameStep action={next} />);
export const Loading = story('onboarding(버튼 loading)', () => (
  <NameStep progress={progress} action={{ ...next, isLoading: true }} />
));
export const SelectToAdvance = story('고르면 바로 넘어감(아래 버튼 없음)', () => <CityStep />);
export const WithPreface = story('머리말(preface) + 계산 기준 링크', () => (
  <CityStep
    preface={
      <>
        <StepNote text="명리일기는 한국에서 널리 쓰는 기준으로 계산해요." />
        <PageLink label="계산 기준 보기" onPress={noop} />
      </>
    }
  />
));
