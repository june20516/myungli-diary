import { noop, story } from '../../story';

import { ShareButton } from '@/design/components/action/share-button';

export default { title: '동작/share-button' };

export const Icon = story('icon/기본', () => (
  <ShareButton variant="icon" label="공유" onPress={noop} />
));

export const Soft = story('soft/기본', () => (
  <ShareButton variant="soft" label="공유" onPress={noop} />
));
