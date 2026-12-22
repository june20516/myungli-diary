import { readContract } from '../support/contract-files';

import { primaryButtonHeights } from '@/design/components/action/primary-button';
import { errorStateIcons } from '@/design/components/feedback/error-state';
import { noticeIcons } from '@/design/components/feedback/notice-banner';
import { textLineRatios } from '@/design/components/feedback/skeleton';
import { STATE_CIRCLE_SIZE } from '@/design/components/feedback/state-layout';
import { toastGaps } from '@/design/components/feedback/toast';

interface Component {
  id: string;
  variants?: { id: string; parts?: { icon?: { name: string } } }[];
  parts: Record<string, Record<string, unknown>>;
  rules: string[];
}

const { components } = JSON.parse(
  readContract('docs/identity/design/components/feedback.json'),
) as {
  components: Component[];
};

function specOf(id: string): Component {
  const spec = components.find((component) => component.id === id);
  if (!spec) throw new Error(`${id} 명세가 없습니다`);
  return spec;
}
const variantsOf = (id: string) => specOf(id).variants ?? [];

test('dialog: 변형과 버튼 높이', () => {
  expect(variantsOf('dialog').map(({ id }) => id)).toEqual(['confirm', 'destructive', 'notice']);
  expect(specOf('dialog').parts.actions?.height).toEqual({
    value: primaryButtonHeights.compact,
    unit: 'px',
  });
});

test('toast: 좌우 여백과 아래 간격', () => {
  const { parts, rules } = specOf('toast');
  expect(parts.container?.maxWidth).toBe(`100% - ${String(toastGaps.side * 2)}px`);
  expect(rules[0]).toContain(`${String(toastGaps.above)}px 위에 뜬다`);
});

test.each([
  ['error-state', errorStateIcons],
  ['notice-banner', noticeIcons],
])('%s: 변형 아이콘(V105)', (id, icons) => {
  const camelCase = (name = '') =>
    name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase());
  expect(icons).toEqual(
    Object.fromEntries(
      variantsOf(id).map((variant) => [variant.id, camelCase(variant.parts?.icon?.name)]),
    ),
  );
});

test('empty-state, error-state: 원의 지름', () => {
  for (const id of ['empty-state', 'error-state']) {
    expect(specOf(id).parts.circle?.size).toEqual({ value: STATE_CIRCLE_SIZE, unit: 'px' });
  }
});

test('skeleton: 글줄 뼈의 비율과 기본 글자', () => {
  const percent = (ratio: number) => `${String(ratio * 100)}%`;
  expect(specOf('skeleton').parts.textLine).toMatchObject({
    type: { default: '{type.body.ui}' },
    height: `글자 줄 높이의 ${percent(textLineRatios.height)}`,
    lastLineWidth: percent(textLineRatios.lastLineWidth),
    radius: '{radius.xs}',
  });
});
