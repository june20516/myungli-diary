import type { ReactNode } from 'react';
import { View } from 'react-native';

import type { IconName } from '../../elements/icon-names';
import { space } from '../../tokens/gen/tokens';

import { StateLayout } from './state-layout';

/** 비어 있을 때(`empty-state`): 아이콘과 문장, 있으면 주 버튼. */
export const EmptyState = ({
  body,
  icon = 'tray',
  action,
  isInline,
  testID,
}: {
  body: string;
  /** 화면 성격에 맞는 아이콘. */
  icon?: IconName;
  /** `PrimaryButton` filled. */
  action?: ReactNode;
  /** 스크롤되는 내용 사이에 놓이는지. */
  isInline?: boolean;
  testID?: string | undefined;
}) => (
  <StateLayout icon={icon} sentence={body} isInline={isInline} testID={testID}>
    {action && <View style={{ marginTop: space.s24 }}>{action}</View>}
  </StateLayout>
);
