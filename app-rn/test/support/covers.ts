import type { Covers } from '../../tool/e2e-coverage/declarations';

/**
 * 이 흐름이 덮는 IA 경로, 상태, 결정. 실행할 때는 아무 일도 하지 않고 `npm run check:e2e-coverage`가 소스에서
 * 읽습니다. 값은 문자열 리터럴만 씁니다. 예: `covers({ exits: ['launch>welcome'], decisions: ['D50'] })`
 */
export const covers: (declared: Covers) => void = () => undefined;
