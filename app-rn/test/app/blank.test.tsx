import { render, screen } from '@testing-library/react-native';

import BlankScreen from '@/app/index';

test('빈 첫 화면을 그립니다', async () => {
  await render(<BlankScreen />);

  expect(screen.getByTestId('blank')).toBeTruthy();
});
