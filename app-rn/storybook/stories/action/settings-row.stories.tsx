import { useState } from 'react';

import { Box, noop, story } from '../../story';

import { SettingsGroup, SettingsRow } from '@/design/components/action/settings-row';

export default { title: '동작/settings-row' };

function Groups() {
  const [isOn, setIsOn] = useState(true);
  return (
    <Box>
      <SettingsGroup heading={{ title: '기본' }}>
        <SettingsRow variant="navigate" label="정보 수정" onPress={noop} />
        <SettingsRow variant="value" label="알림 시각" value="오전 8:00" onPress={noop} />
        <SettingsRow variant="toggle" label="알림" toggled={isOn} onToggle={setIsOn} />
        <SettingsRow variant="navigate" label="계산 기준" />
      </SettingsGroup>
      <SettingsGroup>
        <SettingsRow variant="destructive" label="로그아웃" onPress={noop} />
      </SettingsGroup>
      <SettingsGroup>
        <SettingsRow variant="readonly" label="호칭" value="별님" />
        <SettingsRow variant="readonly" label="출생지" value="로스앤젤레스, 미국 캘리포니아주" />
      </SettingsGroup>
    </Box>
  );
}

export const AllGroups = story('묶음', () => <Groups />);
