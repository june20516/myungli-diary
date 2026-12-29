import { useState } from 'react';

import { story } from '../../story';

import { ReactionButton } from '@/design/components/sentence/reaction-button';

export default { title: '문장/reaction-button' };

function Reaction() {
  const [isOn, setIsOn] = useState(false);
  return <ReactionButton isOn={isOn} onChange={setIsOn} label="이 문장 좋아요" />;
}

export const Toggling = story('눌러서 켜고 끄기', () => <Reaction />);
