import { noop, story } from '../../story';

import { RenderedTextView } from '@/design/components/sentence/rendered-text-view';
import { TermToken } from '@/design/components/sentence/term-token';

export default { title: '문장/term-token' };

export const Inline = story('inline', () => (
  <RenderedTextView
    type="sentenceBody"
    text={{ segments: [{ text: '식신', term: 'TenGod.SIKSIN' }] }}
    onTerm={noop}
  />
));
export const Label = story('label', () => <TermToken label="식신" onPress={noop} />);
