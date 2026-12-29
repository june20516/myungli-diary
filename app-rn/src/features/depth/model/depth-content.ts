import type { ReactNode } from 'react';

import type { components } from '@/core/api/gen/schema';
import type { SlotId } from '@/core/ia/ia';

type Schemas = components['schemas'];
type RenderedText = Schemas['RenderedText'];

/** 사주 표의 칸마다 하나씩인 원국 개인 해석의 자리(A58). */
export type PersonalReadingKey = Pick<Schemas['PersonalReading'], 'kind'> &
  Partial<Pick<Schemas['PersonalReading'], 'position' | 'index' | 'shinsal'>>;

/** 근거를 찾는 응답. `opened`는 시트를 연 때의 것입니다. */
export type EvidenceSubject =
  /** 오늘 응답. 연 채 자정을 넘겨도 그 응답에서 찾습니다(A134 ⑧, A141). */
  | { readonly kind: 'daily'; readonly opened: Schemas['Daily'] }
  /** 나의 사주. `personal`이 있으면 표 칸에서 연 것이라 그 자리의 개인 해석만 보입니다. */
  | {
      readonly kind: 'chart';
      readonly opened: Schemas['Chart'];
      readonly personal?: PersonalReadingKey;
    };

/** 근거를 볼 문장과 그 문장이 든 응답. */
export interface TermOrigin {
  /** 슬롯 id. 같은 슬롯을 여러 카드가 쓰면 `<슬롯>#<카드나 덕>`입니다(A134). */
  readonly slotId: string;
  readonly subject: EvidenceSubject;
}

/** 두 색 시트의 색 하나(D119, V114). */
export interface ExplainColor {
  readonly element: Schemas['FiveElement'];
  readonly name: string;
  readonly body: RenderedText;
  readonly bodySlotId: SlotId;
  readonly origin: TermOrigin;
}

/** 풀이 시트가 보일 내용. 여는 쪽은 무엇을 풀이할지만 고르고, 그리는 방식은 시트가 정합니다(V62, V71). */
export type ExplainContent =
  /** 사전의 용어. `origin`이 있을 때만 오늘 그런 이유와 근거 진입점이 붙습니다. */
  | {
      readonly kind: 'term';
      readonly termId: string;
      readonly origin?: TermOrigin;
      /** 제목 대신 놓는 태그. */
      readonly head?: ReactNode;
      /** 그 태그가 붙은 일기를 모아 보는 링크를 둘 태그 키. 대표 태그의 뜻에만 줍니다. */
      readonly diaryTag?: string;
    }
  /** 응답의 문장(행운 칩, 덕일). `origin`이 있으면 끝에 그 문장의 근거 진입점을 둡니다(V118). */
  | {
      readonly kind: 'sentence';
      readonly title: string;
      readonly body: RenderedText;
      /** 본문 아래에 붙이는 것(시간 칩의 24시간 띠). */
      readonly attachment?: ReactNode;
      /** 본문과 `attachment` 사이. 없으면 풀이 시트의 기본 간격입니다. */
      readonly attachmentGap?: number;
      readonly origin?: TermOrigin;
    }
  /** 행운 색이 둘인 날의 두 색. */
  | {
      readonly kind: 'colorPair';
      readonly title: string;
      readonly intro: string;
      readonly colors: readonly ExplainColor[];
    };

/** 근거 시트를 여는 요청. `tags`와 `sentence`는 시트 위에 놓는, 근거를 볼 문장입니다(V80). */
export interface EvidenceRequest {
  readonly origin: TermOrigin;
  /** 그 문장을 정한 태그. 누를 수 없습니다. */
  readonly tags?: readonly ReactNode[];
  readonly sentence?: RenderedText;
}
