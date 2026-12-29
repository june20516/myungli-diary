import { File, Paths } from 'expo-file-system';
import Share from 'react-native-share';

import { SdkFailure } from './crash-reporter';
import type { ShareSheet } from './share';

/** 받는 앱에 보이는 파일 이름. */
const FILE_NAME = 'myungli.png';

/** 실제 공유 시트. 파일을 옮겨 이름을 붙이며, 앞서 공유한 파일은 덮어씁니다. */
export const osShareSheet: ShareSheet = {
  sharePng: async (uri, text) => {
    const image = new File(Paths.cache, FILE_NAME);
    await new File(uri).move(image, { overwrite: true });
    try {
      await Share.open({ url: image.uri, message: text, type: 'image/png', failOnCancel: false });
    } catch {
      throw new SdkFailure('share.open');
    }
  },
};
