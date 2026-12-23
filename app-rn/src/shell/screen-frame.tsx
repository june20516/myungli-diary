import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { UnexpectedError } from '@/core/api/app-error';
import { ErrorState } from '@/design/components/feedback/error-state';
import { RenderErrorBoundary } from '@/design/components/feedback/render-error-boundary';
import { ToastScope } from '@/design/components/feedback/toast-anchor';
import { SheetHost } from '@/design/components/frame/sheet-host';
import { SurfaceActiveContext } from '@/design/interaction/surface-active';
import { useTheme } from '@/design/theme/theme';

/** 뿌리에 쌓이는 화면 하나의 틀. 화면마다 자기 시트와 토스트 자리를 갖습니다. */
export function ScreenFrame({ isActive, children }: { isActive: boolean; children: ReactNode }) {
  return (
    <SurfaceActiveContext value={isActive}>
      <SheetHost>
        <ToastScope>
          <ScreenErrorBoundary>{children}</ScreenErrorBoundary>
        </ToastScope>
      </SheetHost>
    </SurfaceActiveContext>
  );
}

/** `ScreenState` 밖(앱 바 등)에서 그리다 난 오류를 화면 하나에 가둡니다(AQ7-R3). */
export function ScreenErrorBoundary({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const [error, setError] = useState<UnexpectedError | null>(null);
  if (error) {
    return (
      <View style={[styles.fill, { backgroundColor: colors.bgBase }]}>
        <ErrorState
          error={error}
          onRetry={() => {
            setError(null);
          }}
        />
      </View>
    );
  }
  return (
    <RenderErrorBoundary
      onError={(failure) => {
        setError(new UnexpectedError(failure));
      }}
    >
      {children}
    </RenderErrorBoundary>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
