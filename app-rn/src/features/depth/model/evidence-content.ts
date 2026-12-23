import type { components } from '@/core/api/gen/schema';
import { isBlankText } from '@/core/api/rendered-text';

type Schemas = components['schemas'];
type RenderedText = Schemas['RenderedText'];

/** 근거 시트의 한 구역. 열렸으면 문단들, 잠겼으면 또렷하게 보일 앞부분입니다. */
interface EvidenceTexts {
  readonly texts: readonly RenderedText[];
  readonly lead: RenderedText | undefined;
}

/** 문장 하나의 판정 근거와 원전. 문장이 없는 근거는 건너뜁니다(A42). */
export function evidenceContentOf(
  slotText: Pick<Schemas['SlotText'], 'evidence' | 'evidencePreview'> | null,
): Record<'basis' | 'source', EvidenceTexts> {
  const { evidence = [], evidencePreview = [] } = slotText ?? {};
  return {
    basis: {
      texts: written(evidence.map(({ basis }) => basis)),
      lead: written(evidencePreview.map(({ basis }) => basis))[0],
    },
    source: {
      texts: sourcesOnce(evidence),
      lead: written(evidencePreview.map(({ source }) => source))[0],
    },
  };
}

/** 문장 자체가 근거인 자리(용신 판정 근거)의 판정 근거. 원전 구역은 없습니다(A129). */
export const yongsinBasisContentOf = ({
  basis,
  basisPreview,
}: Schemas['Yongsin']): Record<'basis', EvidenceTexts> => ({
  basis: { texts: written([basis?.text]), lead: written([basisPreview])[0] },
});

/** 원전은 같은 것을 처음 한 번만 그립니다(#924). 문장이 없는 근거는 자리를 차지하지 않습니다. */
function sourcesOnce(evidence: readonly Schemas['Evidence'][]): RenderedText[] {
  const byRef = new Map<string, RenderedText>();
  for (const { source, sourceRef } of evidence) {
    if (source && !isBlankText(source) && !byRef.has(sourceRef)) byRef.set(sourceRef, source);
  }
  return [...byRef.values()];
}

const written = (texts: readonly (RenderedText | undefined)[]): RenderedText[] =>
  texts.filter((text) => text !== undefined && !isBlankText(text)) as RenderedText[];
