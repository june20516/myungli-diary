import { messagesByLanguage } from '@/core/l10n/messages';
import { dayMasterText } from '@/features/me/presentation/chart-text';

const { ko, en, ja } = messagesByLanguage;

test('만세력 기준 줄의 일간은 언어의 원고대로 이름이나 독음을 괄호에 씁니다(W75)', () => {
  expect(dayMasterText(ko, 'gyeong', '경금')).toBe('庚(경금)');
  expect(dayMasterText(en, 'gyeong', 'Gyeonggeum')).toBe('庚 (Gyeonggeum)');
  expect(dayMasterText(ja, 'gyeong', '庚')).toBe('庚（かのえ）');
  expect(ko.sajuChartManseBasis({ stem: dayMasterText(ko, 'gyeong', '경금') })).toBe(
    '내 일간 庚(경금) 기준',
  );
});

test('사전에 이름이 없거나 비었으면 독음을 씁니다(A145 ②)', () => {
  expect(dayMasterText(ko, 'gyeong', null)).toBe('庚(경)');
  expect(dayMasterText(en, 'gyeong', '')).toBe('庚 (Gyeong)');
  expect(dayMasterText(ja, 'gyeong', undefined)).toBe('庚（かのえ）');
});
