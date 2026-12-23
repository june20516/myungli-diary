import { evidenceContentOf } from '@/features/depth/model/evidence-content';

const text = (value: string) => ({ segments: [{ text: value }] });
const evidence = (
  sourceRef: string,
  texts: { basis?: ReturnType<typeof text>; source?: ReturnType<typeof text> } = {},
) => ({ ruleId: 'rule', sourceRef, ...texts });

test('판정 근거와 원전을 순서대로 모으고, 문장이 없거나 빈 것은 건너뜁니다(A42)', () => {
  const content = evidenceContentOf({
    evidence: [
      evidence('a', { basis: text('첫째 근거'), source: text('첫째 원전') }),
      evidence('b', { basis: text(' '), source: text('') }),
      evidence('c', { basis: text('셋째 근거') }),
    ],
  });
  expect(content.basis.texts).toEqual([text('첫째 근거'), text('셋째 근거')]);
  expect(content.source.texts).toEqual([text('첫째 원전')]);
});

test('같은 원전은 처음 한 번만, 판정 근거는 모두입니다(#924)', () => {
  const content = evidenceContentOf({
    evidence: [
      evidence('a', { basis: text('하나'), source: text('원전 가') }),
      evidence('a', { basis: text('하나'), source: text('원전 가') }),
      evidence('b', { source: text('원전 나') }),
    ],
  });
  expect(content.basis.texts).toHaveLength(2);
  expect(content.source.texts).toEqual([text('원전 가'), text('원전 나')]);
});

test('원전 문장이 없는 근거는 뒤의 같은 원전을 막지 않습니다(#924)', () => {
  const { source } = evidenceContentOf({
    evidence: [evidence('a', { basis: text('근거') }), evidence('a', { source: text('원전') })],
  });
  expect(source.texts).toEqual([text('원전')]);
});

test('잠긴 앞부분은 구역마다 처음 있는 문장입니다(D106)', () => {
  const content = evidenceContentOf({
    evidencePreview: [{ source: text('원전 앞') }, { basis: text('근거 앞') }],
  });
  expect(content.basis).toEqual({ texts: [], lead: text('근거 앞') });
  expect(content.source).toEqual({ texts: [], lead: text('원전 앞') });
});

test('응답에 그 문장이 없으면 비어 있습니다', () => {
  const empty = { texts: [], lead: undefined };
  expect(evidenceContentOf(null)).toEqual({ basis: empty, source: empty });
});
