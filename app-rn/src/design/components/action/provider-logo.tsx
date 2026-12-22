import { Image } from 'react-native';
import { Path } from 'react-native-svg';

import googleOnDark from '../../../../assets/brand/google/g_logo_dark.png';
import googleOnLight from '../../../../assets/brand/google/g_logo_light.png';
import lineIcon from '../../../../assets/brand/line/line_icon.png';
import { Vector } from '../../elements/vector';

import type { SocialProvider } from './social-providers';

/** 벡터 로고. `assets/brand/`의 공식 자산에서 옮긴 값이고, 같은지는 시험이 확인합니다. */
export const vectorLogos = {
  kakao: {
    viewBox: '59.3632 14.3633 17.2740 17.2740',
    path: 'M68.001 16.5225C64.4222 16.5225 61.5225 19.0037 61.5225 22.0641C61.5225 24.0312 62.7219 25.7596 64.5292 26.7423L63.9181 29.2113C63.8954 29.285 63.9132 29.364 63.9619 29.4184C63.9975 29.457 64.0461 29.478 64.0931 29.478C64.1337 29.478 64.1742 29.464 64.2082 29.4341L66.834 27.5144C67.2117 27.5723 67.6007 27.6039 67.9994 27.6039C71.5767 27.6039 74.478 25.1226 74.478 22.0623C74.478 19.002 71.5783 16.5225 68.001 16.5225Z',
  },
  apple: {
    viewBox: '20.5 16 15 19',
    path: 'M28.2226562,20.3846154 C29.0546875,20.3846154 30.0976562,19.8048315 30.71875,19.0317864 C31.28125,18.3312142 31.6914062,17.352829 31.6914062,16.3744437 C31.6914062,16.2415766 31.6796875,16.1087095 31.65625,16 C30.7304687,16.0362365 29.6171875,16.640178 28.9492187,17.4494596 C28.421875,18.06548 27.9414062,19.0317864 27.9414062,20.0222505 C27.9414062,20.1671964 27.9648438,20.3121424 27.9765625,20.3604577 C28.0351562,20.3725366 28.1289062,20.3846154 28.2226562,20.3846154 Z M25.2929688,35 C26.4296875,35 26.9335938,34.214876 28.3515625,34.214876 C29.7929688,34.214876 30.109375,34.9758423 31.375,34.9758423 C32.6171875,34.9758423 33.4492188,33.792117 34.234375,32.6325493 C35.1132812,31.3038779 35.4765625,29.9993643 35.5,29.9389701 C35.4179688,29.9148125 33.0390625,28.9122695 33.0390625,26.0979021 C33.0390625,23.6579784 34.9140625,22.5588048 35.0195312,22.474253 C33.7773438,20.6382708 31.890625,20.5899555 31.375,20.5899555 C29.9804688,20.5899555 28.84375,21.4596313 28.1289062,21.4596313 C27.3554688,21.4596313 26.3359375,20.6382708 25.1289062,20.6382708 C22.8320312,20.6382708 20.5,22.5950413 20.5,26.2911634 C20.5,28.5861411 21.3671875,31.013986 22.4335938,32.5842339 C23.3476562,33.9129053 24.1445312,35 25.2929688,35 Z',
  },
} as const;

/** 카카오 심볼의 공식 색. */
export const KAKAO_SYMBOL = '#191919';

/** 제공자의 공식 로고. 이름은 놓인 버튼이 읽습니다. */
export function ProviderLogo({
  provider,
  size,
  isDark,
  tint,
}: {
  provider: SocialProvider;
  size: number;
  /** Apple 로고의 색과, Google "G"가 놓인 바탕(테마)을 고릅니다. */
  isDark: boolean;
  /** LINE 꺼짐의 로고색. */
  tint?: string | undefined;
}) {
  switch (provider) {
    case 'kakao':
      return <VectorLogo {...vectorLogos.kakao} size={size} color={KAKAO_SYMBOL} />;
    case 'apple':
      return (
        <VectorLogo {...vectorLogos.apple} size={size} color={isDark ? '#000000' : '#FFFFFF'} />
      );
    case 'line':
      return (
        <Image
          testID="provider-logo"
          source={lineIcon}
          style={{ width: size, height: size }}
          {...(tint !== undefined && { tintColor: tint })}
        />
      );
    case 'google':
      return (
        <Image
          testID="provider-logo"
          source={isDark ? googleOnDark : googleOnLight}
          style={{ width: size, height: size }}
        />
      );
  }
}

/** 높이가 `size`이고 폭은 로고의 비율을 따릅니다. Apple 로고는 폭이 높이보다 좁습니다. */
function VectorLogo({
  viewBox,
  path,
  size,
  color,
}: {
  viewBox: string;
  path: string;
  size: number;
  color: string;
}) {
  const [, , width, height] = viewBox.split(' ').map(Number) as [number, number, number, number];
  return (
    <Vector testID="provider-logo" width={(size * width) / height} height={size} viewBox={viewBox}>
      <Path d={path} fill={color} />
    </Vector>
  );
}
