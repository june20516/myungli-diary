import * as Application from 'expo-application';
import * as Device from 'expo-device';

import type { components } from '../api/gen/schema';

/** 문의에 함께 보내는 앱과 기기 정보(D102 ①). 사용자가 고칠 수 없는 값입니다. */
export type AppDeviceInfo = Pick<
  components['schemas']['InquiryInput'],
  'appVersion' | 'os' | 'deviceModel'
>;

export function readDeviceInfo(): AppDeviceInfo {
  const version = Application.nativeApplicationVersion ?? '';
  const build = Application.nativeBuildVersion;
  return deviceInfoOf({
    appVersion: build ? `${version}+${build}` : version,
    os: joinWords(Device.osName, Device.osVersion),
    // iOS의 modelId는 "iPhone15,2" 같은 기종 번호이고, Android에는 없습니다.
    deviceModel: Device.modelId ?? joinWords(Device.manufacturer, Device.modelName),
  });
}

/** 읽은 값을 계약의 글자 형식과 길이에 맞춥니다. 비면 `unknown`입니다. */
export const deviceInfoOf = ({ appVersion, os, deviceModel }: AppDeviceInfo): AppDeviceInfo => ({
  appVersion: fit(appVersion.replace(/[^0-9A-Za-z.+_-]/g, ''), 64),
  os: fit(withoutControls(os), 64),
  deviceModel: fit(withoutControls(deviceModel), 128),
});

const joinWords = (...words: (string | null)[]): string => words.filter(Boolean).join(' ');

const withoutControls = (value: string): string => value.replace(/[\x00-\x1f\x7f]/g, ' ');

const fit = (value: string, maxLength: number): string =>
  value.trim().slice(0, maxLength) || 'unknown';
