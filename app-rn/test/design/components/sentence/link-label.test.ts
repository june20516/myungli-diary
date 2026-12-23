import { caretRiseOf, caretWeightOf } from '@/design/components/sentence/link-label';
import { fontOf, lineMetricsOf } from '@/design/text/line-metrics';
import { koType } from '@/design/tokens/gen/tokens';

test('화살표는 링크 글자가 600부터 굵어집니다', () => {
  expect(caretWeightOf('500')).toBe('regular');
  expect(caretWeightOf('600')).toBe('bold');
  expect(caretWeightOf('700')).toBe('bold');
});

test('화살표가 올라간 만큼 줄이 높아집니다', () => {
  // 원래 앱을 iOS 26.5에서 잰 값입니다. 기본 크기와 손쉬운 사용 크기(배율 28/17).
  const riseAt = (scale: number) =>
    caretRiseOf(
      lineMetricsOf(fontOf(koType.labelLg), koType.labelLg, koType.labelLg.fontSize * scale),
    );
  expect(riseAt(1)).toBe(1);
  expect(riseAt(28 / 17)).toBe(2);
});
