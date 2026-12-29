import { createContext, type ReactNode, use, useEffect, useState } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import {
  type AnimatedRef,
  type SharedValue,
  useAnimatedRef,
  useSharedValue,
} from 'react-native-reanimated';

/** 토스트가 그 위에 뜨는 자리(아래 고정 버튼). */
export interface ToastAnchorSpot {
  readonly ref: AnimatedRef;
  readonly isMounted: SharedValue<boolean>;
}

/** 화면이나 시트 하나의 자리. 한 화면에 하나입니다. */
interface ToastScopeStore {
  current(): ToastAnchorSpot | undefined;
  /** 자리를 등록하고, 지우는 함수를 돌려줍니다. */
  register(spot: ToastAnchorSpot): () => void;
}

function createToastScope(): ToastScopeStore {
  let current: ToastAnchorSpot | undefined;
  return {
    current: () => current,
    register(spot) {
      current = spot;
      return () => {
        if (current === spot) current = undefined;
      };
    },
  };
}

const ToastScopeContext = createContext<ToastScopeStore>(createToastScope());

export const useToastScope = (): ToastScopeStore => use(ToastScopeContext);

/** 화면이나 시트마다 하나씩 감쌉니다. 그 안의 토스트는 그 안의 `ToastAnchor`만 봅니다. */
export function ToastScope({ children }: { children: ReactNode }) {
  const [scope] = useState(createToastScope);
  return <ToastScopeContext value={scope}>{children}</ToastScopeContext>;
}

/**
 * 화면 아래에 고정된 버튼 자리. 이 화면의 토스트는 버튼을 덮지 않게 그 위에 뜨고, 키보드가 올라와 버튼이 움직이면
 * 함께 움직입니다(V51).
 */
export function ToastAnchor({
  style,
  children,
}: {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const scope = useToastScope();
  const ref = useAnimatedRef();
  const isMounted = useSharedValue(true);
  useEffect(() => {
    isMounted.value = true;
    const unregister = scope.register({ ref, isMounted });
    return () => {
      isMounted.value = false;
      unregister();
    };
  }, [scope, ref, isMounted]);
  return (
    <View ref={ref} collapsable={false} style={style}>
      {children}
    </View>
  );
}
