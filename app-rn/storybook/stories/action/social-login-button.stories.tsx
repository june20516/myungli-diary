import { Box, noop, story } from '../../story';

import { useMessages } from '@/core/l10n/messages-context';
import {
  ConnectedProviderRow,
  SocialLoginButton,
} from '@/design/components/action/social-login-button';
import {
  providerLoginLabel,
  providerName,
  type SocialProvider,
} from '@/design/components/action/social-providers';

export default { title: '동작/social-login-button' };

interface State {
  provider: SocialProvider;
  loading?: boolean;
  onPress?: () => void;
}

function Login({ provider, ...state }: State) {
  const messages = useMessages();
  return (
    <Box>
      <SocialLoginButton
        provider={provider}
        label={providerLoginLabel(messages, provider)}
        {...state}
      />
    </Box>
  );
}

function Connected({ provider }: State) {
  const messages = useMessages();
  return (
    <Box>
      <ConnectedProviderRow
        provider={provider}
        name={providerName(messages, provider)}
        onPress={noop}
      />
    </Box>
  );
}

const ready = (provider: SocialProvider) =>
  story(`${provider}/기본`, () => <Login provider={provider} onPress={noop} />);
const loading = (provider: SocialProvider) =>
  story(`${provider}/loading`, () => <Login provider={provider} onPress={noop} loading />);
const off = (provider: SocialProvider) =>
  story(`${provider}/꺼짐`, () => <Login provider={provider} />);
const connected = (provider: SocialProvider) =>
  story(`${provider}/connected(login-methods)`, () => <Connected provider={provider} />);

export const Kakao = ready('kakao');
export const KakaoLoading = loading('kakao');
export const KakaoOff = off('kakao');
export const KakaoConnected = connected('kakao');
export const Line = ready('line');
export const LineLoading = loading('line');
export const LineOff = off('line');
export const LineConnected = connected('line');
export const Google = ready('google');
export const GoogleLoading = loading('google');
export const GoogleOff = off('google');
export const GoogleConnected = connected('google');
export const Apple = ready('apple');
export const AppleLoading = loading('apple');
export const AppleOff = off('apple');
export const AppleConnected = connected('apple');
