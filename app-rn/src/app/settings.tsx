import { useQuery } from '@tanstack/react-query';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useStore } from 'zustand';

import { appErrorOf } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import { FALLBACK_TIMEZONE } from '@/core/clock/timezone';
import { editModePathOf } from '@/core/ia/dated-path';
import { pathOf } from '@/core/ia/ia';
import { type AppLanguage, messagesByLanguage } from '@/core/l10n/messages';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import { errorMessage } from '@/core/l10n/problem-messages';
import { useDialogs } from '@/design/components/feedback/feedback-host';
import { useToast } from '@/design/components/feedback/toast';
import { InnerPage } from '@/design/components/frame/inner-page';
import { useSheets } from '@/design/components/frame/sheet-host';
import { profileOptions } from '@/features/profile/application/profile-queries';
import { adFreeExpiryText } from '@/features/purchase/model/purchase-labels';
import { offersBirthplaceNotice } from '@/features/settings/model/settings-values';
import { BirthplaceNoticeSheet } from '@/features/settings/presentation/birthplace-notice-sheet';
import { LanguageSheet } from '@/features/settings/presentation/language-sheet';
import { NotifyTimeSheet } from '@/features/settings/presentation/notify-time-sheet';
import { SettingsList, type VersionLabel } from '@/features/settings/presentation/settings-list';
import { AccountScreen } from '@/shell/account-screen';
import type { AccountServices } from '@/shell/account-services';
import { useAppServices } from '@/shell/app-services-context';
import { useOpenScreen } from '@/shell/use-open-screen';

type Profile = components['schemas']['Profile'];

export default function SettingsRoute() {
  const { settingsBarTitle } = useMessages();
  return (
    <InnerPage screenId="settings" title={settingsBarTitle}>
      <AccountScreen>{(account) => <Settings account={account} />}</AccountScreen>
    </InnerPage>
  );
}

function Settings({ account }: { account: AccountServices }) {
  const { profile, profileEditing, settings } = account;
  const messages = useMessages();
  const language = useLanguage();
  const dialogs = useDialogs();
  const openScreen = useOpenScreen();
  const { thisDevice, entry } = useAppServices();
  const device = useStore(thisDevice.store);
  const adFree = useStore(entry.store, ({ snapshot }) => snapshot?.me?.adFree);
  const state = useQuery(profileOptions(profile));
  const save = useSaveOrToast();
  const editNotification = useNotificationSheet(account);
  const editLanguage = useLanguageSheets(account);
  useSentNotice(account);

  async function logout(): Promise<void> {
    const isConfirmed = await dialogs.ask({
      variant: 'confirm',
      title: messages.settingsLogoutConfirm,
      confirm: messages.settingsLogoutConfirmLogout,
      cancel: messages.settingsLogoutConfirmCancel,
      testID: 'settings.logout.confirm',
    });
    if (isConfirmed) await save(settings.signOut);
  }

  return (
    <SettingsList
      profile={state}
      notification={device?.notification}
      adFreeUntil={
        adFree
          ? adFreeExpiryText(language, adFree, state.data?.currentTimezone ?? FALLBACK_TIMEZONE)
          : null
      }
      version={useVersionLabel()}
      saving={settings.saving}
      onReload={state.refetch}
      onEditNotification={editNotification}
      onEditLanguage={editLanguage}
      onOpen={(id) => {
        if (id === 'profile-edit') profileEditing.start();
        openScreen(id);
      }}
      onLogout={logout}
    />
  );
}

/** 저장하고, 실패하면 토스트로 알리고 false를 돌려줍니다. */
function useSaveOrToast(): (action: () => Promise<unknown>) => Promise<boolean> {
  const messages = useMessages();
  const showToast = useToast();
  return async (action) => {
    try {
      await action();
      return true;
    } catch (error) {
      showToast(errorMessage(messages, appErrorOf(error)));
      return false;
    }
  };
}

function useNotificationSheet({ settings }: AccountServices): () => Promise<void> {
  const messages = useMessages();
  const sheets = useSheets();
  const { thisDevice, push } = useAppServices();
  return async () => {
    await sheets.open({
      size: 'half',
      label: messages.settingsNotifyLabel,
      content: (close) => (
        <NotifyTimeSheet
          initial={thisDevice.store.getState()?.notification ?? { status: 'not_asked' }}
          onSave={settings.setNotification}
          hasPermission={() => push.hasPermission()}
          onClose={close}
        />
      ),
    });
  };
}

/** 언어를 고르고, 필요하면 바뀐 언어로 출생지를 안내합니다(A60). */
function useLanguageSheets({
  settings,
  stepEdits,
  profileEditing,
}: AccountServices): (profile: Profile) => Promise<void> {
  const messages = useMessages();
  const language = useLanguage();
  const sheets = useSheets();
  const router = useRouter();
  const openScreen = useOpenScreen();
  const save = useSaveOrToast();

  /** 고른 도시는 확인 창을 띄우는 정보 수정에 넘깁니다(A6). */
  function openBirthplace(): void {
    stepEdits.handOver('birthplace', {
      initial: null,
      finish: (city) => {
        profileEditing.start({ city });
        router.replace(pathOf('profile-edit'));
      },
    });
    openScreen('birthplace', editModePathOf('birthplace'));
  }

  async function offerBirthplace(chosen: AppLanguage): Promise<void> {
    const isEntering = await sheets.open<boolean>({
      size: 'half',
      label: messagesByLanguage[chosen].birthplaceBarTitle,
      content: (close) => (
        <BirthplaceNoticeSheet
          onEnter={() => {
            close(true);
          }}
        />
      ),
    });
    if (isEntering) openBirthplace();
  }

  return async ({ birth }) => {
    const chosen = await sheets.open<AppLanguage>({
      size: 'half',
      label: messages.settingsLanguageLabel,
      content: (close) => <LanguageSheet current={language} onPick={close} />,
    });
    if (!chosen) return;
    const isSaved = await save(() => settings.setLanguage(chosen));
    if (isSaved && offersBirthplaceNotice(chosen, birth.place)) await offerBirthplace(chosen);
  };
}

/** 문의를 보내고 돌아왔으면 이 화면에서 알립니다(V55). */
function useSentNotice({ inquiries }: AccountServices): void {
  const { contactSentToast } = useMessages();
  const showToast = useToast();
  useFocusEffect(
    useCallback(() => {
      if (inquiries.sentNotice.take())
        showToast(contactSentToast, { testID: 'contact.sent.toast' });
    }, [inquiries, showToast, contactSentToast]),
  );
}

function useVersionLabel(): VersionLabel | null {
  const messages = useMessages();
  const { appVersion: version, stagingBuild: build } = useAppServices();
  if (version === '') return null;
  return build === null
    ? { text: messages.settingsVersionLabel({ version }), slotId: 'settings.version.label' }
    : {
        text: messages.settingsVersionLabelStaging({ version, build }),
        slotId: 'settings.version.label-staging',
      };
}
