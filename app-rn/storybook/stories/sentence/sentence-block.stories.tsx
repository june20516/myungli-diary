import { noop, story } from '../../story';

import { sample } from './sample';

import { LockedSentence, SentenceBlock } from '@/design/components/sentence/sentence-block';

export default { title: '문장/sentence-block' };

export const Card = story('card', () => (
  <SentenceBlock variant="card" text={sample} showsTerms onTerm={noop} />
));
export const Body = story('body', () => (
  <SentenceBlock variant="body" text={sample} showsTerms onTerm={noop} />
));
export const Preview = story('preview', () => <SentenceBlock variant="preview" text={sample} />);
export const Locked = story('locked', () => <LockedSentence lead={sample} onOpen={noop} />);
