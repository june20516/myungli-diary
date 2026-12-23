import { ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from 'zustand';

import type { SettingsField, SettingsService } from '../application/settings-service';
import { languageNames, notificationLabel } from '../model/settings-values';

import type { components } from '@/core/api/gen/schema';
import type { ScreenId, SlotId } from '@/core/ia/ia';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import { SettingsGroup, SettingsRow } from '@/design/components/action/settings-row';
import { type AsyncState, failedWithoutValue } from '@/design/components/feedback/screen-state';
import { useLoadErrorToast } from '@/design/components/feedback/use-load-error-toast';
import { useSingleOpen } from '@/design/interaction/use-single-open';
import { AppText } from '@/design/text/app-text';
import { useTheme } from '@/design/theme/theme';
import { space } from '@/design/tokens/gen/tokens';

type Schemas = components['schemas'];
type Profile = Schemas['Profile'];

/** 목록 맨 아래의 앱 버전(D154). prod 빌드는 버전만, staging 빌드는 빌드 번호까지입니다. */
export interface VersionLabel {
  readonly text: string;
  readonly slotId: SlotId;
}

/**
 * 설정(`settings`, A59, D79). 알림과 언어 줄은 값을 받는 동안 꺼지고, 받지 못했으면 눌러 다시 받습니다. 저장하는 동안
 * 그 줄이, 로그아웃하는 동안 모든 줄이 꺼집니다.
 */
export function SettingsList({
  profile,
  notification,
  adFreeUntil,
  version,
  saving: savingStore,
  onReload,
  onEditNotification,
  onEditLanguage,
  onOpen,
  onLogout,
}: {
  profile: AsyncState<Profile>;
  /** 이 기기의 알림(D157 ③). 등록하기 전이면 undefined입니다. */
  notification: Schemas['NotificationSetting'] | undefined;
  /** 광고 제거권이 끝나는 날. 없으면 null입니다. */
  adFreeUntil: string | null;
  /** 읽지 못했으면 null입니다. */
  version: VersionLabel | null;
  saving: SettingsService['saving'];
  onReload: () => unknown;
  onEditNotification: () => Promise<void>;
  onEditLanguage: (profile: Profile) => Promise<void>;
  onOpen: (id: ScreenId) => void;
  onLogout: () => Promise<void>;
}) {
  const messages = useMessages();
  const language = useLanguage();
  const saving = useStore(savingStore);
  const openOnce = useSingleOpen();
  const { bottom } = useSafeAreaInsets();
  useLoadErrorToast(profile.error);

  const isSigningOut = saving.has('signOut');
  const whenIdle = (action: () => void) => (isSigningOut ? undefined : action);
  const opens = (id: ScreenId) =>
    whenIdle(() => {
      onOpen(id);
    });

  function valuePress(field: SettingsField, edit: (profile: Profile) => Promise<void>) {
    const { data } = profile;
    if (!data) return failedWithoutValue(profile) ? whenIdle(() => void onReload()) : undefined;
    if (saving.has(field)) return undefined;
    return whenIdle(() => {
      openOnce(() => edit(data));
    });
  }

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.list, { paddingBottom: space.s24 + bottom }]}
    >
      <SettingsGroup>
        <SettingsRow
          testID="settings.row.notify"
          variant="value"
          label={messages.settingsNotifyLabel}
          leading="bell"
          value={
            profile.data && notification && notificationLabel(messages, language, notification)
          }
          onPress={valuePress('notification', onEditNotification)}
        />
        <SettingsRow
          testID="settings.row.language"
          variant="value"
          label={messages.settingsLanguageLabel}
          leading="translate"
          value={profile.data && languageNames[language]}
          onPress={valuePress('language', onEditLanguage)}
        />
      </SettingsGroup>
      <SettingsGroup>
        <SettingsRow
          testID="settings.ad-free.label"
          variant="value"
          label={messages.settingsAdFreeLabel}
          leading="prohibit"
          value={
            adFreeUntil === null
              ? undefined
              : messages.settingsAdFreeLabelActive({ date: adFreeUntil })
          }
          onPress={opens('ad-free')}
        />
      </SettingsGroup>
      <SettingsGroup>
        <SettingsRow
          testID="settings.row.login-methods"
          variant="navigate"
          label={messages.loginMethodsBarTitle}
          leading="key"
          onPress={opens('login-methods')}
        />
        <SettingsRow
          testID="settings.row.profile-edit"
          variant="navigate"
          label={messages.profileEditBarTitle}
          leading="userCircle"
          onPress={opens('profile-edit')}
        />
        <SettingsRow
          testID="settings.row.calc-basis"
          variant="navigate"
          label={messages.calcBasisBarTitle}
          leading="globeHemisphereEast"
          onPress={opens('calc-basis')}
        />
        <SettingsRow
          testID="settings.row.legal"
          variant="navigate"
          label={messages.legalBarTitle}
          leading="fileText"
          onPress={opens('legal')}
        />
        <SettingsRow
          testID="settings.row.contact"
          variant="navigate"
          label={messages.settingsContactLabel}
          leading="chatCircleText"
          onPress={opens('contact')}
        />
      </SettingsGroup>
      <SettingsGroup>
        <SettingsRow
          testID="settings.row.logout"
          variant="destructive"
          label={messages.settingsLogoutLabel}
          leading="signOut"
          onPress={whenIdle(() => {
            openOnce(onLogout);
          })}
        />
        <SettingsRow
          testID="settings.row.account-delete"
          variant="destructive"
          label={messages.accountDeleteBarTitle}
          leading="trash"
          onPress={opens('account-delete')}
        />
      </SettingsGroup>
      {version && <VersionText {...version} />}
    </ScrollView>
  );
}

function VersionText({ text, slotId }: VersionLabel) {
  const { colors } = useTheme();
  return (
    <AppText type="captionMd" color={colors.textSecondary} testID={slotId} style={styles.version}>
      {text}
    </AppText>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: space.s20, paddingTop: space.s8 },
  version: { marginTop: space.s24, textAlign: 'center' },
});
