import type { ReactNode } from 'react';
import {
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';

import { AppIcon } from '../../elements/app-icon';
import { Breathing } from '../../elements/breathing';
import { InkPressable } from '../../interaction/ink-pressable';
import { AppText } from '../../text/app-text';
import { useBoldText } from '../../text/bold-text';
import { lineMetricsOf } from '../../text/line-metrics';
import { useTextScaler } from '../../text/text-scale';
import { type Theme, useTheme } from '../../theme/theme';
import { iconSizes, radii, space } from '../../tokens/gen/tokens';

import { BreathingDots } from './breathing-dots';
import { ProviderLogo } from './provider-logo';
import type { SocialProvider } from './social-providers';

import { useMessages } from '@/core/l10n/messages-context';

/** 제공자의 공식 가이드가 정한 색. 토큰으로 바꾸지 않습니다. */
export const providerColors = {
  kakao: { background: '#FEE500', label: 'rgba(0, 0, 0, 0.85)' },
  line: {
    background: '#06C755',
    label: '#FFFFFF',
    separator: 'rgba(0, 0, 0, 0.08)',
    pressedOverlay: 'rgba(0, 0, 0, 0.3)',
    disabled: {
      background: '#FFFFFF',
      border: 'rgba(229, 229, 229, 0.6)',
      label: 'rgba(30, 30, 30, 0.2)',
    },
  },
  google: {
    light: { background: '#FFFFFF', border: '#747775', label: '#1F1F1F' },
    dark: { background: '#131314', border: '#8E918F', label: '#E3E3E3' },
  },
  apple: {
    light: { background: '#000000', label: '#FFFFFF' },
    dark: { background: '#FFFFFF', label: '#000000' },
  },
} as const;

/** 버튼과 배지의 크기. 높이는 최소값이라 글자가 커지면 면도 커집니다. */
export const socialButtonSizes = {
  minHeight: 52,
  logo: 20,
  logoInset: space.s16,
  badge: 20,
  badgeSymbol: 14,
  disabledOpacity: 0.4,
} as const;

/** 시스템 글꼴의 위아래 높이(글자 크기의 비율). */
const systemFonts = {
  sfPro: { ascent: 0.9521, descent: 0.2412 },
  roboto: { ascent: 0.9277, descent: 0.2441 },
  notoSansCjk: { ascent: 1.16, descent: 0.288 },
} as const;

/** `text`의 줄 높이를 정하는 시스템 글꼴. Android는 한글과 가나가 섞이면 줄 전체가 그 글자의 글꼴을 따릅니다. */
function systemFontOf(text: string) {
  if (Platform.OS === 'ios') return systemFonts.sfPro;
  return /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7a3]/.test(text)
    ? systemFonts.notoSansCjk
    : systemFonts.roboto;
}

/** Google 가이드의 글자(Google Sans Medium 14/20). 앱에 그 글꼴이 없어 시스템 글꼴로 그립니다. */
export const googleLabel = { fontSize: 14, lineHeight: 20 } as const;

/**
 * 글자 양옆에 비우는 폭. 로고가 왼쪽에 있어도 글자가 가운데에 오게 양쪽을 같이 비웁니다. LINE은 로고 칸(버튼
 * 높이만 한 정사각) 끝의 구분선 뒤까지입니다.
 */
export const labelInsetOf = (provider: SocialProvider): number =>
  provider === 'line'
    ? socialButtonSizes.minHeight + 1 + space.s8
    : socialButtonSizes.logoInset + socialButtonSizes.logo + space.s8;

/**
 * 소셜 로그인 버튼(`social-login-button`). 색, 로고, 문구는 제공자의 공식 가이드와 자산을 따릅니다. 순서는 화면이
 * `providerOrder`로 정합니다.
 */
export function SocialLoginButton({
  provider,
  label,
  onPress,
  loading = false,
  testID,
}: {
  provider: SocialProvider;
  /** 제공자의 공식 문구. */
  label: string;
  /** 없으면 꺼짐입니다(다른 버튼이 처리 중). */
  onPress?: (() => void) | undefined;
  loading?: boolean;
  testID?: string | undefined;
}) {
  const theme = useTheme();
  const { actionBusy } = useMessages();
  const isDark = theme.scheme === 'dark';
  const isLine = provider === 'line';
  const isOff = onPress === undefined;
  const look = lookOf(provider, { isDark, isOff });
  // LINE은 가이드에 꺼짐 색이 따로 있어 흐리지 않습니다.
  const isDimmed = isOff && !loading && !isLine;

  return (
    <Press
      hasInk={!isLine}
      testID={testID}
      disabled={isOff || loading}
      onPress={onPress}
      accessibilityLabel={loading ? actionBusy : label}
      inkColor={look.label}
      needsOffscreenAlphaCompositing={isDimmed}
      style={[styles.face, { backgroundColor: look.background }, isDimmed && styles.dimmed]}
    >
      {look.border !== undefined && <InsideBorder color={look.border} />}
      <View style={[styles.label, { paddingHorizontal: labelInsetOf(provider) }]}>
        {loading ? (
          <BreathingDots color={look.label} />
        ) : (
          <ProviderLabel provider={provider} color={look.label} theme={theme}>
            {label}
          </ProviderLabel>
        )}
      </View>
      {!loading && (
        <View style={styles.logo}>
          <ProviderLogo
            provider={provider}
            size={socialButtonSizes.logo}
            isDark={isDark}
            tint={isLine && isOff ? look.label : undefined}
          />
        </View>
      )}
      {!loading && isLine && (
        <View
          testID="social-login-separator"
          style={[
            styles.separator,
            { backgroundColor: look.border ?? providerColors.line.separator },
          ]}
        />
      )}
    </Press>
  );
}

/** 누르는 면. LINE은 먹 번짐 대신 가이드의 덮개를 바탕 바로 위에 얹습니다. */
function Press({
  hasInk,
  inkColor,
  children,
  ...props
}: Omit<PressableProps, 'children'> & {
  hasInk: boolean;
  inkColor: string;
  style: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  if (hasInk) {
    return (
      <InkPressable {...props} inkColor={inkColor} borderRadius={radii.md}>
        {children}
      </InkPressable>
    );
  }
  return (
    <Pressable accessibilityRole="button" {...props}>
      {({ pressed }) => (
        <>
          {pressed && (
            <View testID="social-login-overlay" style={[styles.overlay, styles.pressed]} />
          )}
          {children}
        </>
      )}
    </Pressable>
  );
}

interface Look {
  readonly background: string;
  readonly label: string;
  readonly border?: string;
}

function lookOf(
  provider: SocialProvider,
  { isDark, isOff }: { isDark: boolean; isOff: boolean },
): Look {
  const mode = isDark ? 'dark' : 'light';
  switch (provider) {
    case 'kakao':
      return providerColors.kakao;
    case 'line': {
      const { disabled, background, label } = providerColors.line;
      return isOff ? disabled : { background, label };
    }
    case 'google':
      return providerColors.google[mode];
    case 'apple':
      return providerColors.apple[mode];
  }
}

/** 카카오와 LINE은 앱 글꼴, Google과 Apple은 가이드대로 기기의 시스템 글꼴입니다. */
function ProviderLabel({
  provider,
  color,
  theme,
  children,
}: {
  provider: SocialProvider;
  color: string;
  theme: Theme;
  children: string;
}) {
  const scale = useTextScaler();
  const isBold = useBoldText();
  if (provider === 'kakao' || provider === 'line') {
    return (
      <AppText type="labelLg" color={color} style={styles.labelText}>
        {children}
      </AppText>
    );
  }
  const { labelLg } = theme.type;
  const line = provider === 'google' ? googleLabel : labelLg;
  const { fontSize, drawnHeight, shift } = lineMetricsOf(
    systemFontOf(children),
    line,
    scale(line.fontSize),
    'proportional',
  );
  return (
    <Text
      allowFontScaling={false}
      style={[
        styles.systemText,
        styles.labelText,
        provider === 'google'
          ? { fontWeight: '500' }
          : { fontWeight: labelLg.fontWeight, letterSpacing: labelLg.letterSpacing },
        isBold && styles.bold,
        { fontSize, lineHeight: drawnHeight, top: shift, color },
      ]}
    >
      {children}
    </Text>
  );
}

/**
 * 로그인 수단 화면의 연결된 줄(`social-login-button` `connected`, V39). 로그인 동작이 아니라 연결 상태라 제공자
 * 색은 로고 배지에만 씁니다. 누르면 떼기 확인을 여는 것은 화면의 몫입니다.
 */
export function ConnectedProviderRow({
  provider,
  name,
  onPress,
  loading = false,
  disabled = false,
  testID,
}: {
  provider: SocialProvider;
  /** 제공자 이름. */
  name: string;
  /** 없으면 마지막 남은 수단이라 누를 수 없습니다. 모양은 그대로입니다. */
  onPress?: (() => void) | undefined;
  /** 떼는 중. 줄 전체가 숨 쉽니다. */
  loading?: boolean;
  /** 다른 버튼이 처리 중. 줄 전체를 흐립니다. */
  disabled?: boolean;
  testID?: string | undefined;
}) {
  const { colors } = useTheme();
  const { actionBusy, a11yListSeparator, loginMethodsRowConnected, loginMethodsRowUnlink } =
    useMessages();
  const label = [name, loginMethodsRowConnected].join(a11yListSeparator);
  const face = [styles.face, { backgroundColor: colors.bgSheet }];
  const content = (
    <>
      <InsideBorder color={colors.line} />
      <View style={styles.connected}>
        <ProviderBadge provider={provider} />
        <AppText type="labelLg" style={styles.name}>
          {name}
        </AppText>
        <View style={styles.state}>
          <AppIcon
            name="check"
            size={iconSizes.s16}
            weight="regular"
            color={colors.actionPrimary}
          />
          <AppText type="captionLg" color={colors.actionPrimary}>
            {loginMethodsRowConnected}
          </AppText>
        </View>
      </View>
    </>
  );

  if (loading) {
    return (
      <View
        testID={testID}
        accessible
        accessibilityRole="button"
        accessibilityState={{ disabled: true }}
        accessibilityLabel={actionBusy}
      >
        <Breathing style={face}>{content}</Breathing>
      </View>
    );
  }
  if (onPress === undefined && !disabled) {
    return (
      <View testID={testID} accessible accessibilityLabel={label} style={face}>
        {content}
      </View>
    );
  }
  return (
    <InkPressable
      testID={testID}
      disabled={disabled}
      onPress={onPress}
      accessibilityLabel={label}
      {...(!disabled && { accessibilityHint: loginMethodsRowUnlink })}
      borderRadius={radii.md}
      needsOffscreenAlphaCompositing={disabled}
      style={[face, disabled && styles.dimmed]}
    >
      {content}
    </InkPressable>
  );
}

/** 제공자 색 배지 안의 로고. 흰 바탕에서도 보이게 합니다. Google "G"는 늘 흰 원 위에 둡니다. */
function ProviderBadge({ provider }: { provider: SocialProvider }) {
  const isDark = useTheme().scheme === 'dark' && provider !== 'google';
  const { background } = lookOf(provider, { isDark, isOff: false });
  return (
    <View
      testID="social-login-badge"
      style={[
        styles.badge,
        {
          backgroundColor: background,
          borderRadius: provider === 'google' ? radii.full : radii.xs,
        },
      ]}
    >
      <ProviderLogo provider={provider} size={socialButtonSizes.badgeSymbol} isDark={isDark} />
    </View>
  );
}

/** 안쪽 1px 테두리. 면에 직접 주면 안의 자리가 1px씩 밀립니다. */
const InsideBorder = ({ color }: { color: string }) => (
  <View
    testID="social-login-border"
    pointerEvents="none"
    style={[styles.overlay, { borderWidth: 1, borderColor: color }]}
  />
);

const styles = StyleSheet.create({
  face: {
    minHeight: socialButtonSizes.minHeight,
    justifyContent: 'center',
    borderRadius: radii.md,
  },
  // Android는 겹친 자식을 따로따로 흐려 로고에 바탕색이 비칩니다. `needsOffscreenAlphaCompositing`과 함께 씁니다.
  dimmed: { opacity: socialButtonSizes.disabledOpacity },
  overlay: { ...StyleSheet.absoluteFill, borderRadius: radii.md },
  pressed: { backgroundColor: providerColors.line.pressedOverlay },
  label: { alignItems: 'center', paddingVertical: space.s8 },
  labelText: { textAlign: 'center' },
  systemText: { includeFontPadding: false },
  // Android는 이 설정이 켜지면 RN이 300을 더합니다.
  bold: { fontWeight: Platform.OS === 'android' ? '400' : '700' },
  logo: {
    position: 'absolute',
    left: socialButtonSizes.logoInset,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  separator: {
    position: 'absolute',
    left: socialButtonSizes.minHeight,
    top: 0,
    bottom: 0,
    width: 1,
  },
  connected: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s8,
    paddingHorizontal: space.s16,
    paddingVertical: space.s8,
  },
  name: { flex: 1 },
  state: { flexDirection: 'row', alignItems: 'center', gap: space.s4 },
  badge: {
    width: socialButtonSizes.badge,
    height: socialButtonSizes.badge,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
