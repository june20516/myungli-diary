import { Component, type ReactNode, use } from 'react';

import { reportError } from '@/core/platform/crash-reporter';
import { CrashReporterContext } from '@/core/platform/crash-reporter-context';

interface Props {
  onError: (error: unknown) => void;
  children: ReactNode;
}

/**
 * 그리다 난 오류가 앱을 끝내거나 빈 화면을 남기지 않게 막고 `onError`로 알립니다(AQ7-R3). 부르는 쪽이 대신 보일
 * 것을 정합니다. 오류는 요약만 보고합니다(D64 ②).
 */
export function RenderErrorBoundary({ onError, children }: Props) {
  const reporter = use(CrashReporterContext);
  return (
    <Boundary
      onError={(error) => {
        if (reporter) reportError(reporter, error);
        onError(error);
      }}
    >
      {children}
    </Boundary>
  );
}

/** React는 그리다 난 오류를 class로만 잡습니다. */
class Boundary extends Component<Props, { hasFailed: boolean }> {
  override state = { hasFailed: false };

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  override componentDidCatch(error: unknown) {
    this.props.onError(error);
  }

  override render() {
    return this.state.hasFailed ? null : this.props.children;
  }
}
