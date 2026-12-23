import { screen } from '@testing-library/react-native';

import type { ScreenId } from '@/core/ia/ia';

/** `id` 화면의 앱 바 제목이 IA 자리(`<화면>.bar.title`)에 `title`로 보이는지. 계약 시험이 화면마다 요구합니다. */
export function expectAppBarTitle(id: ScreenId, title: string): void {
  expect(screen.getByTestId(`${id}.bar.title`)).toHaveAccessibleName(title);
}
