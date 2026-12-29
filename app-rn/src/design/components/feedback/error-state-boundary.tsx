import { type ReactNode, useState } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { ErrorState } from './error-state';
import { RenderErrorBoundary } from './render-error-boundary';

import { UnexpectedError } from '@/core/api/app-error';

/** 그리다 난 오류를 이 자리에 가두고 `error-state`를 대신 보입니다. 다시 시도하면 새로 그립니다. */
export function ErrorStateBoundary({
  errorStyle,
  children,
}: {
  /** 오류를 보일 때의 틀. */
  errorStyle: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const [error, setError] = useState<UnexpectedError | null>(null);
  if (error) {
    return (
      <View style={errorStyle}>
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
