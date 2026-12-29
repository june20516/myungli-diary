import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';

import { appErrorOf } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import { editModePathOf } from '@/core/ia/dated-path';
import { pathOf } from '@/core/ia/ia';
import { useMessages } from '@/core/l10n/messages-context';
import { errorMessage } from '@/core/l10n/problem-messages';
import { useToast } from '@/design/components/feedback/toast';
import { InnerPage } from '@/design/components/frame/inner-page';
import type { StepId, StepValues } from '@/features/onboarding/application/step-edits';
import { profileOptions } from '@/features/profile/application/profile-queries';
import {
  ProfileEditForm,
  type ProfileField,
} from '@/features/profile/presentation/profile-edit-form';
import { AccountScreen } from '@/shell/account-screen';
import type { AccountServices } from '@/shell/account-services';
import { useOpenScreen } from '@/shell/use-open-screen';

type Profile = components['schemas']['Profile'];

export default function ProfileEditRoute() {
  const { profileEditBarTitle } = useMessages();
  return (
    <InnerPage screenId="profile-edit" title={profileEditBarTitle}>
      <AccountScreen>{(account) => <ProfileEdit account={account} />}</AccountScreen>
    </InnerPage>
  );
}

function ProfileEdit({ account }: { account: AccountServices }) {
  const { profile, profileEditing, stepEdits } = account;
  const messages = useMessages();
  const showToast = useToast();
  const router = useRouter();
  const openScreen = useOpenScreen();
  const [editor] = useState(profileEditing.current);
  const state = useQuery(profileOptions(profile));

  /** 입력 화면을 열고, 고른 값을 가지고 이 화면으로 돌아옵니다. */
  function openStep<Id extends StepId>(
    id: Id,
    initial: StepValues[Id] | null,
    onPick: (value: StepValues[Id]) => void,
    birthDate?: StepValues['onboard-birth'],
  ): void {
    stepEdits.handOver(id, {
      initial,
      ...(birthDate && { birthDate }),
      finish: (value) => {
        onPick(value);
        router.back();
      },
    });
    openScreen(id, editModePathOf(id));
  }

  /** 호칭은 가벼운 값이라 확인 없이 바로 저장합니다. */
  function saveHonorific(honorific: string): void {
    if (honorific === state.data?.honorific) return;
    editor.saveHonorific(honorific).catch((error: unknown) => {
      showToast(errorMessage(messages, appErrorOf(error)));
    });
  }

  function edit(field: ProfileField, { honorific, birth }: Profile): void {
    switch (field) {
      case 'honorific':
        openStep('onboard-call', honorific, saveHonorific);
        break;
      case 'date':
        openStep('onboard-birth', birth, ({ calendar, date, isLeapMonth }) => {
          editor.edit({ date: { calendar, date, isLeapMonth } });
        });
        break;
      case 'time':
        openStep(
          'onboard-time',
          birth.time,
          (time) => {
            editor.edit({ time });
          },
          birth,
        );
        break;
      case 'gender':
        openStep('onboard-gender', birth.gender, (gender) => {
          editor.edit({ gender });
        });
        break;
      case 'place':
        openStep('birthplace', null, (city) => {
          editor.edit({ city });
        });
        break;
    }
  }

  return (
    <ProfileEditForm
      profile={state}
      editor={editor}
      onReload={state.refetch}
      onEdit={edit}
      onSaved={() => {
        router.dismissTo(pathOf('my-saju'));
      }}
    />
  );
}
