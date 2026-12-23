import { useRouter } from 'expo-router';

/** 지금 화면 자리에 바로 들어온 화면임을 뿌리 쌓기에 알리는 query. 들어온 뒤에는 지웁니다. */
const ENTER = 'enter';
const IN_PLACE = 'in-place';

/** 지금 화면을 밀기 움직임 없이 다른 화면으로 바꿉니다. 새 화면의 내용은 `ScreenState`가 스미며 보입니다. */
export function useSwapScreen(): (path: string) => void {
  const router = useRouter();
  return (path) => {
    router.replace(`${path}${path.includes('?') ? '&' : '?'}${ENTER}=${IN_PLACE}`);
  };
}

export const entersInPlace = (params: object | undefined): boolean =>
  params !== undefined && ENTER in params && params[ENTER] === IN_PLACE;

/** 들어온 표시를 지우는 params. 남겨 두면 뒤로 갈 때도 움직이지 않습니다. */
export const enteredParams = { [ENTER]: undefined };
