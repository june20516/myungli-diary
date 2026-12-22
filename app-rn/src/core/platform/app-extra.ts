import Constants from 'expo-constants';

import type { AppExtra } from '../../../config/app-extra';

/** 빌드할 때 정한 값. 모양은 app config가 같은 타입으로 확인합니다. */
export const appExtra = Constants.expoConfig?.extra as AppExtra;
