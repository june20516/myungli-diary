import { noop, story } from '../../story';

import { RenderedTextView } from '@/design/components/sentence/rendered-text-view';

export default { title: '요소/term' };

export const InSentence = story('문장 안', () => (
  <RenderedTextView
    type="bodyUi"
    text={{
      segments: [
        { text: '오늘은 ' },
        { text: '식신', term: 'TenGod.SIKSIN' },
        { text: '이 힘을 얻는 날입니다.' },
      ],
    }}
    onTerm={noop}
  />
));
