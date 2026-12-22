import { cssGradient } from '@/design/tokens/css-gradient';

const gradient = {
  angle: 90,
  stops: [
    { color: '#47634c', position: 0 },
    { color: 'rgba(1, 2, 3, 0.5)', position: 0.5 },
    { color: '#a75c53', position: 1 },
  ],
};

test('토큰의 각도와 멈춤을 CSS로 적습니다', () => {
  expect(cssGradient(gradient)).toBe(
    'linear-gradient(90deg, #47634c 0%, rgba(1, 2, 3, 0.5) 50%, #a75c53 100%)',
  );
});

test('자리가 정한 각도를 주면 각도만 바뀝니다', () => {
  expect(cssGradient(gradient, 135)).toMatch(/^linear-gradient\(135deg, #47634c 0%/);
});
