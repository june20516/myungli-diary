import { useQuery } from '@tanstack/react-query';
import { useLocales } from 'expo-localization';
import { useStore } from 'zustand';

import { useAppServices } from './app-services-context';

import { type AppLocale, resolveAppLocale } from '@/core/l10n/app-locale';
import { profileCopyOptions } from '@/features/profile/application/profile-queries';

/** 기기에 둔 프로필 사본. 저장한 적이 없으면 null입니다. */
export function useProfileCopy() {
  const services = useAppServices();
  const account = useStore(services.account);
  return useQuery(profileCopyOptions(account?.profile ?? null));
}

/** 앱의 언어와 기기 지역. 언어는 프로필 사본을 따르고, 사본이 없으면 기기를 따릅니다(A60). */
export function useAppLocale(): AppLocale {
  const { device } = useAppServices();
  const [osLocale] = useLocales();
  return resolveAppLocale(device.locale ?? osLocale, useProfileCopy().data?.language ?? null);
}
