import type { components } from '@/core/api/gen/schema';
import type { CalendarDate } from '@/core/clock/calendar-date';
import type { EvidenceRequest, ExplainContent } from '@/features/depth/model/depth-content';

/** 오늘 화면에서 여는 것들. 시트는 닫힐 때 끝납니다. */
export interface TodayExits {
  readonly explain: (content: ExplainContent) => Promise<unknown>;
  readonly evidence: (request: EvidenceRequest) => Promise<unknown>;
  /** 사주 기운 시트. `rank`는 누른 대표 태그의 응답 순서입니다(A113). */
  readonly tag: (daily: components['schemas']['Daily'], rank: number) => Promise<unknown>;
  readonly sharePreview: () => Promise<unknown>;
  readonly daySheet: (date: CalendarDate) => Promise<unknown>;
  readonly writeDiary: (date: CalendarDate) => void;
  readonly viewDiary: (id: string) => void;
}
