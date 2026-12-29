import { useNavigation, useRouter } from 'expo-router';
import type { NavigationProp, ParamListBase } from 'expo-router/react-navigation';
import { useCallback } from 'react';

import { pathOf, type ScreenId } from '@/core/ia/ia';

type Navigation = NavigationProp<ParamListBase>;

/** 이 화면 위에 다른 화면을 엽니다. 날짜처럼 주소에 붙는 값이 있으면 `location`을 줍니다. 이미 다른 화면이 덮었으면(빠르게 두 번 누름) 열지 않습니다. */
export function useOpenScreen(): (id: ScreenId, location?: string) => void {
  const router = useRouter();
  const navigation = useNavigation<Navigation>();
  return useCallback(
    (id, location = pathOf(id)) => {
      if (isOnTop(navigation)) router.push(location);
    },
    [navigation, router],
  );
}

/** 탭 안의 화면은 탭 틀까지 맨 위여야 합니다. */
function isOnTop(navigation: Navigation): boolean {
  if (!navigation.isFocused()) return false;
  const parent = navigation.getParent();
  return parent === undefined || isOnTop(parent);
}
