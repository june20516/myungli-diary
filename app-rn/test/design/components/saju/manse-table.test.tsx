import { render, screen } from '@testing-library/react-native';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';
import { measureBoxes } from '../../../support/measure-layout';

import { ManseTable, ManseTableSkeleton } from '@/design/components/saju/manse-table';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const BASIS = '내 일간 庚(경금) 기준';
const empty = { hour: null, day: null, month: null, year: null };
const show = (basisGlyph = '庚') =>
  render(
    <DesignHarness>
      <ManseTable
        basis={BASIS}
        basisGlyph={basisGlyph}
        columns={empty}
        onBandPress={() => undefined}
      />
    </DesignHarness>,
  );
const family = (text: string) =>
  (flatStyle(screen.getByText(text)) as { fontFamily?: string }).fontFamily;

beforeEach(() => {
  setFontScale(1);
  measureBoxes({ width: 336, height: 16 });
});

test('기준 줄은 일간 한자만 한자 글꼴이고 한 번에 읽습니다', async () => {
  await show();
  expect(flatStyle(screen.getByLabelText(BASIS))).toMatchObject({
    color: colors.textSecondary,
    fontSize: 13,
  });
  expect(family('庚')).toMatch(/^PretendardJP/);
  expect(family('(경금) 기준')).not.toMatch(/^PretendardJP/);
});

test('일간이 문장에 없으면 문장 그대로 그립니다', async () => {
  await show('辛');
  expect(screen.getByLabelText(BASIS)).toHaveTextContent(BASIS);
});

test('기준 줄도 1.3배에서 멈춥니다', async () => {
  setFontScale(2);
  await show();
  expect(flatStyle(screen.getByLabelText(BASIS))).toMatchObject({ fontSize: 13 * 1.3 });
});

test('불러오는 중: 기준 줄 절반 폭과 띠 표의 뼈', async () => {
  await render(
    <DesignHarness>
      <ManseTableSkeleton />
    </DesignHarness>,
  );
  const bones = screen.getAllByTestId('skeleton-bone', { includeHiddenElements: true });
  expect(bones).toHaveLength(17);
  expect(flatStyle(bones[0] as never).width).toBe('50%');
});
