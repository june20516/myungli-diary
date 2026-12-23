import { useStore } from 'zustand';

import type { ProfileEditor } from '../application/profile-editor';
import { applyEdits, type BirthField, birthFields, changedFields } from '../model/birth-edits';

import { birthFieldLabel } from './birth-labels';

import type { components } from '@/core/api/gen/schema';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import { errorMessage } from '@/core/l10n/problem-messages';
import { PrimaryButton } from '@/design/components/action/primary-button';
import { SettingsGroup, SettingsRow } from '@/design/components/action/settings-row';
import { useDialogs } from '@/design/components/feedback/feedback-host';
import { NoticeBanner } from '@/design/components/feedback/notice-banner';
import { type AsyncState, failedWithoutValue } from '@/design/components/feedback/screen-state';
import { useLastDefined } from '@/design/components/feedback/use-last-defined';
import { useLoadErrorToast } from '@/design/components/feedback/use-load-error-toast';
import { ActionsPage } from '@/design/components/frame/actions-page';
import { useSingleOpen } from '@/design/interaction/use-single-open';
import { space } from '@/design/tokens/gen/tokens';

type Profile = components['schemas']['Profile'];

/** 고칠 항목과 지금 값. */
export type ProfileField = 'honorific' | BirthField;

/**
 * 정보 수정(`profile-edit`, A62). 줄을 누르면 그 값을 받는 화면이 열립니다. 출생 정보는 바뀐 것만 확인 창에 보이고
 * 저장합니다. 저장하지 못하면 배너로 알리고, 다시 시도할 때는 이미 확인한 것이라 묻지 않습니다.
 */
export function ProfileEditForm({
  profile,
  editor,
  onReload,
  onEdit,
  onSaved,
}: {
  profile: AsyncState<Profile>;
  editor: ProfileEditor;
  onReload: () => unknown;
  /** `shown`은 저장하지 않은 변경까지 더한 값입니다. */
  onEdit: (field: ProfileField, shown: Profile) => void;
  onSaved: () => void;
}) {
  const messages = useMessages();
  const language = useLanguage();
  const dialogs = useDialogs();
  const openOnce = useSingleOpen();
  const { edits, savingHonorific, isSavingBirth, error } = useStore(editor.store);
  useLoadErrorToast(profile.error);

  const saved = profile.data;
  const shown = saved && { ...saved, ...applyEdits(saved, edits) };
  const changes = saved && shown ? changedFields(saved.birth, shown.birth) : [];
  const canSave = changes.length > 0 && !isSavingBirth && savingHonorific === null;
  const bannerText = useLastDefined(error ? errorMessage(messages, error) : undefined);

  /** 값을 받지 못했으면 눌러 다시 받고, 받거나 저장하는 중에는 꺼집니다. */
  function pressOf(field: ProfileField): (() => void) | undefined {
    if (!shown) return failedWithoutValue(profile) ? () => void onReload() : undefined;
    if (isSavingBirth || (field === 'honorific' && savingHonorific !== null)) return undefined;
    return () => {
      onEdit(field, shown);
    };
  }

  async function save(before: Profile, after: Profile): Promise<void> {
    if (!error) {
      const labelOf = (value: Profile) =>
        changes.map((field) => birthFieldLabel(messages, language, field, value)).join(', ');
      const isConfirmed = await dialogs.ask({
        variant: 'confirm',
        title: messages.profileEditRecalcConfirmTitle,
        body: messages.profileEditRecalcConfirmBody({
          before: labelOf(before),
          after: labelOf(after),
        }),
        confirm: messages.profileEditRecalcConfirmSave,
        cancel: messages.profileEditRecalcConfirmCancel,
        testID: 'profile-edit.recalc.confirm',
      });
      if (!isConfirmed) return;
    }
    if (await editor.saveBirth(before)) onSaved();
  }

  const birthRows = {
    date: { testID: 'profile-edit.row.birth', label: messages.onboardBirthBarTitle },
    time: { testID: 'profile-edit.row.time', label: messages.onboardTimeBarTitle },
    gender: { testID: 'profile-edit.row.gender', label: messages.onboardGenderBarTitle },
    place: { testID: 'profile-edit.row.birthplace', label: messages.birthplaceBarTitle },
  };
  return (
    <ActionsPage
      contentStyle={{ paddingTop: space.s8 }}
      actionsGap={0}
      actions={
        <PrimaryButton
          testID="profile-edit.save"
          label={error ? messages.actionRetry : messages.onboardingSave}
          loading={isSavingBirth}
          onPress={
            saved && shown && canSave
              ? () => {
                  openOnce(() => save(saved, shown));
                }
              : undefined
          }
        />
      }
    >
      <NoticeBanner
        testID="profile-edit.error"
        variant="error"
        message={bannerText ?? ''}
        present={error !== null}
      />
      <SettingsGroup>
        <SettingsRow
          testID="profile-edit.row.call"
          variant="value"
          label={messages.onboardCallBarTitle}
          value={savingHonorific ?? saved?.honorific}
          onPress={pressOf('honorific')}
        />
      </SettingsGroup>
      <SettingsGroup
        heading={{ note: messages.profileEditRecalcNotice, testID: 'profile-edit.recalc.notice' }}
      >
        {birthFields.map((field) => (
          <SettingsRow
            key={field}
            {...birthRows[field]}
            variant="value"
            value={shown && birthFieldLabel(messages, language, field, shown)}
            onPress={pressOf(field)}
          />
        ))}
      </SettingsGroup>
    </ActionsPage>
  );
}
