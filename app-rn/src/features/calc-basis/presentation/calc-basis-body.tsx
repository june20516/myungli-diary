import { useState } from 'react';

import { longitudeDegreesText, type TimeBasis } from '../model/time-basis';

import type { SlotId } from '@/core/ia/ia';
import type { Messages } from '@/core/l10n/messages';
import { useMessages } from '@/core/l10n/messages-context';
import { SeepPresence } from '@/design/components/feedback/seep-presence';
import { SkeletonBlock } from '@/design/components/feedback/skeleton';
import { ProsePageBody } from '@/design/components/frame/page-layouts';
import { SentenceBlock, SentenceSkeleton } from '@/design/components/sentence/sentence-block';

/**
 * 계산 기준(D71)의 문단들. 경도 문단만 출생 입력으로 구한 기준을 기다리고, 모르거나 구하지 못하면 자리도 남기지
 * 않습니다(A29).
 */
export function CalcBasisBody({
  timeBasis,
  isLoading,
}: {
  timeBasis: TimeBasis | undefined;
  isLoading: boolean;
}) {
  const messages = useMessages();
  return (
    <ProsePageBody>
      <Paragraph slotId="calc-basis.convention.body" text={messages.calcBasisConventionBody} />
      <Paragraph slotId="calc-basis.schools.body" text={messages.calcBasisSchoolsBody} />
      <LongitudeParagraph timeBasis={timeBasis} isLoading={isLoading} />
      <Paragraph slotId="calc-basis.lunar.body" text={messages.calcBasisLunarBody} />
    </ProsePageBody>
  );
}

const Paragraph = ({ slotId, text }: { slotId: SlotId; text: string }) => (
  <SentenceBlock variant="body" text={{ segments: [{ text }] }} slotId={slotId} />
);

/** 기다렸다가 받은 문단만 스며 나타납니다. 받아 둔 값이면 바로 보입니다. */
function LongitudeParagraph({
  timeBasis,
  isLoading,
}: {
  timeBasis: TimeBasis | undefined;
  isLoading: boolean;
}) {
  const messages = useMessages();
  const [wasLoading, setWasLoading] = useState(isLoading);
  if (isLoading && !wasLoading) setWasLoading(true);

  if (timeBasis) {
    return (
      <SeepPresence present animateInitial={wasLoading}>
        <Paragraph slotId="calc-basis.longitude.body" text={longitudeText(messages, timeBasis)} />
      </SeepPresence>
    );
  }
  if (!isLoading) return null;
  return (
    <SkeletonBlock>
      <SentenceSkeleton variant="body" />
    </SkeletonBlock>
  );
}

/** 보정 분의 부호와 서머타임으로 문구를 고릅니다(A28, #214). */
export function longitudeText(
  messages: Messages,
  { longitude, correctionMinutes, daylightSavingMinutes }: TimeBasis,
): string {
  const degrees = longitudeDegreesText(longitude);
  const place =
    longitude >= 0
      ? messages.calcBasisLongitudeBodyEast({ degrees })
      : messages.calcBasisLongitudeBodyWest({ degrees });
  const values = {
    longitude: place,
    minutes: Math.abs(correctionMinutes),
    dstMinutes: daylightSavingMinutes,
  };
  const isDst = daylightSavingMinutes !== 0;
  if (correctionMinutes > 0) {
    return isDst
      ? messages.calcBasisLongitudeBodyDstAdd(values)
      : messages.calcBasisLongitudeBodyAdd(values);
  }
  if (correctionMinutes < 0) {
    return isDst
      ? messages.calcBasisLongitudeBodyDstSubtract(values)
      : messages.calcBasisLongitudeBodySubtract(values);
  }
  return isDst
    ? messages.calcBasisLongitudeBodyDstNone(values)
    : messages.calcBasisLongitudeBodyNone(values);
}
