import { setStringAsync } from 'expo-clipboard';
import { Platform, Pressable, View } from 'react-native';

import { haptics } from '../../interaction/haptics';
import { AppText } from '../../text/app-text';
import { ClippedLines } from '../../text/clipped-lines';
import { useTheme } from '../../theme/theme';
import { space } from '../../tokens/gen/tokens';
import { PrimaryButton } from '../action/primary-button';

import { StateLayout } from './state-layout';
import { useToast } from './toast';

import { type AppError, OfflineError, ProblemError } from '@/core/api/app-error';
import { useMessages } from '@/core/l10n/messages-context';
import { errorMessage } from '@/core/l10n/problem-messages';

/** 변형의 아이콘. `offline`은 연결도 없고 받아 둔 내용도 없을 때입니다. */
export const errorStateIcons = { generic: 'warningCircle', offline: 'wifiSlash' } as const;

/** 오류일 때(`error-state`): 아이콘과 문장, 다시 시도, 문의 번호. 빨간색을 쓰지 않습니다. */
export function ErrorState({
  error,
  onRetry,
  isInline,
  testID,
}: {
  error: AppError;
  /** 없으면 다시 시도를 그리지 않습니다(되풀이해도 소용없는 오류). */
  onRetry?: (() => void) | undefined;
  /** 스크롤되는 내용 사이에 놓이는지. */
  isInline?: boolean;
  testID?: string | undefined;
}) {
  const messages = useMessages();
  const traceId = error instanceof ProblemError ? error.traceId : '';
  const variant = error instanceof OfflineError ? 'offline' : 'generic';
  return (
    <StateLayout
      icon={errorStateIcons[variant]}
      sentence={errorMessage(messages, error)}
      isAlert
      isInline={isInline}
      testID={testID}
    >
      <View style={{ marginTop: space.s24 }}>
        {onRetry && (
          <PrimaryButton label={messages.actionRetry} variant="quiet" onPress={onRetry} />
        )}
        {traceId !== '' && <TraceId traceId={traceId} />}
      </View>
    </StateLayout>
  );
}

/** 문의 번호. 길게 누르면 번호만 복사합니다. */
function TraceId({ traceId }: { traceId: string }) {
  const { colors } = useTheme();
  const { traceIdLabel, traceIdCopied } = useMessages();
  const showToast = useToast();
  const label = traceIdLabel({ traceId });
  const copy = async () => {
    await setStringAsync(traceId);
    haptics.light();
    showToast(traceIdCopied);
  };
  return (
    <Pressable
      accessibilityLabel={label}
      onLongPress={() => void copy()}
      {...(Platform.OS === 'android' && {
        accessibilityActions: [{ name: 'longpress' }],
        onAccessibilityAction: () => void copy(),
      })}
      style={{ marginTop: space.s12 }}
    >
      {/* 이름 뒤에서만 줄이 바뀌고, 번호는 가장 좁은 화면에서도 한 줄입니다(V138). */}
      <ClippedLines type="captionMd" lines={2}>
        <AppText type="captionMd" color={colors.textSecondary} style={{ textAlign: 'center' }}>
          {label}
        </AppText>
      </ClippedLines>
    </Pressable>
  );
}
