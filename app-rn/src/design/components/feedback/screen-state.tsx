import { type ReactNode, useEffect, useEffectEvent, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { EmptyState } from './empty-state';
import { ErrorState } from './error-state';
import { NoticeBanner } from './notice-banner';
import { RenderErrorBoundary } from './render-error-boundary';
import { SeepPresence } from './seep-presence';
import { SKELETON_DELAY, SkeletonBlock } from './skeleton';
import { useRetryHold } from './use-retry-hold';

import { type AppError, appErrorOf, OfflineError, UnexpectedError } from '@/core/api/app-error';
import { useMessages } from '@/core/l10n/messages-context';

/** 화면이 받는 값. TanStack Query의 결과를 그대로 넘길 수 있습니다. */
export interface AsyncState<T> {
  readonly data: T | undefined;
  readonly error: Error | null;
  readonly isFetching: boolean;
}

/** 보일 값 없이 실패로 끝났는지. 줄을 "다시 받기"로 바꿀 때 씁니다. */
export const failedWithoutValue = ({ data, error, isFetching }: AsyncState<unknown>): boolean =>
  data === undefined && error !== null && !isFetching;

type Content<T> =
  | {
      /** 값이 있을 때의 내용. 오프라인 배너는 위에 한 줄로 놓입니다. */ data: (
        value: T,
      ) => ReactNode;
    }
  | {
      /** 배너가 내용과 함께 스크롤되는 화면. `notice`를 스크롤의 첫 줄에 놓습니다. */
      dataWithNotice: (value: T, notice: ReactNode) => ReactNode;
    };

/**
 * 화면의 상태를 명세대로 보입니다.
 *
 * | 값 | 보이는 것 |
 * | --- | --- |
 * | 없음, 받는 중이나 다시 시도 중 | skeleton |
 * | 없음, 오류 | `error-state` |
 * | 있음, 그리다 오류 | `error-state`(AQ7-R3) |
 * | 있음, 갱신 중 | 값 그대로 |
 * | 있음, 오프라인 오류나 `isStale` | 값과 `offline` 배너 |
 * | 있음, 그 밖의 오류 | 값 그대로. `onStaleError`로 알립니다. |
 * | 있음, `isEmpty` | `empty-state` |
 */
export function ScreenState<T>({
  state,
  onRetry,
  skeleton,
  isEmpty,
  isStale,
  empty,
  onStaleError,
  skeletonDelay = SKELETON_DELAY,
  fillsSkeleton = false,
  isInline = false,
  ...content
}: {
  state: AsyncState<T>;
  /** 없으면 오류에 다시 시도를 그리지 않습니다. Promise를 돌려주면 끝날 때까지 skeleton을 둡니다. */
  onRetry?: (() => unknown) | undefined;
  /** 화면 배치대로 놓은 뼈. */
  skeleton: ReactNode;
  isEmpty?: (value: T) => boolean;
  /** 연결하지 못해 받아 둔 값인지. 오류가 없어도 `offline` 배너를 보입니다. */
  isStale?: (value: T) => boolean;
  /** 빈 상태. 없으면 기본 문구입니다. */
  empty?: ReactNode;
  /** 값이 있는데 오프라인이 아닌 오류가 났을 때 오류마다 한 번 불립니다. */
  onStaleError?: (error: AppError) => void;
  skeletonDelay?: number;
  /** skeleton이 남는 높이를 채우거나 그 높이에 맞춰 줄어드는지. 아니면 제 높이입니다. */
  fillsSkeleton?: boolean;
  /** 스크롤되는 내용 사이에 놓이는지. 오류가 내용 높이만큼만 차지합니다. */
  isInline?: boolean;
} & Content<T>) {
  const [broken, setBroken] = useState<{ value: T; error: AppError } | null>(null);
  // 그리지 못한 값은 받지 못한 것으로 봅니다.
  const isBroken = broken !== null && broken.value === state.data;
  const { isFetching } = state;
  const data = isBroken ? undefined : state.data;
  const error = isBroken ? broken.error : state.error;
  const { isHolding, retry } = useRetryHold(isFetching);

  const reportStaleError = useEffectEvent((failure: Error) => {
    if (data === undefined || failure instanceof OfflineError) return;
    onStaleError?.(appErrorOf(failure));
  });
  useEffect(() => {
    if (error) reportStaleError(error);
  }, [error]);

  if (isHolding || (data === undefined && (isFetching || error === null))) {
    return (
      <SkeletonBlock
        testID="screen-state.loading"
        delay={isHolding ? 0 : skeletonDelay}
        style={fillsSkeleton && styles.fill}
      >
        {skeleton}
      </SkeletonBlock>
    );
  }
  if (data === undefined) {
    return (
      <SeepPresence key="error" present testID="screen-state.error" style={styles.fill}>
        <ErrorState
          error={appErrorOf(error)}
          isInline={isInline}
          onRetry={
            onRetry &&
            (() => {
              retry(async () => {
                await onRetry();
                setBroken(null);
              });
            })
          }
        />
      </SeepPresence>
    );
  }

  return (
    <RenderErrorBoundary
      onError={(failure) => {
        setBroken({ value: data, error: new UnexpectedError(failure) });
      }}
    >
      <Loaded
        data={data}
        isOffline={error instanceof OfflineError}
        isStale={isStale}
        isEmpty={isEmpty}
        empty={empty}
        content={content}
      />
    </RenderErrorBoundary>
  );
}

/** 값이 있을 때. 값을 읽는 일은 모두 여기서 해서, 값의 모양이 어긋난 오류를 바깥 경계가 받습니다. */
function Loaded<T>({
  data,
  isOffline,
  isStale,
  isEmpty,
  empty,
  content,
}: {
  data: T;
  isOffline: boolean;
  isStale: ((value: T) => boolean) | undefined;
  isEmpty: ((value: T) => boolean) | undefined;
  empty: ReactNode;
  content: Content<T>;
}) {
  const messages = useMessages();
  const notice = (
    <NoticeBanner
      variant="offline"
      message={messages.noticeOffline}
      present={isOffline || (isStale?.(data) ?? false)}
    />
  );
  if (isEmpty?.(data)) {
    return (
      <SeepPresence key="empty" present testID="screen-state.empty" style={styles.fill}>
        {notice}
        <View style={styles.fill}>{empty ?? <EmptyState body={messages.emptyStateDefault} />}</View>
      </SeepPresence>
    );
  }
  return (
    <SeepPresence key="data" present testID="screen-state.data" style={styles.fill}>
      {'dataWithNotice' in content ? (
        content.dataWithNotice(data, notice)
      ) : (
        <>
          {notice}
          <View style={styles.fill}>{content.data(data)}</View>
        </>
      )}
    </SeepPresence>
  );
}

const styles = StyleSheet.create({ fill: { flexGrow: 1, flexShrink: 1 } });
