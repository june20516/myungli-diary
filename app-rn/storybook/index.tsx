import { LiteUI } from '@storybook/react-native-ui-lite';
import { registerRootComponent } from 'expo';

import { Capture } from './capture';
import { view } from './storybook.requires';

const Storybook = view.getStorybookUI({ shouldPersistSelection: false, CustomUIComponent: LiteUI });

/** 앱 대신 여는 컴포넌트 카탈로그(`npm run storybook`)와 그림 수집 화면(`npm run storybook:capture`). */
registerRootComponent(process.env.EXPO_PUBLIC_STORYBOOK_CAPTURE === 'true' ? Capture : Storybook);
