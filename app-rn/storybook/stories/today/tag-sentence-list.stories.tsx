import { Box, noop, story } from '../../story';

import { guideQuestion, line } from './sample';

import { type TagSentence, TagSentenceList } from '@/design/components/today/tag-sentence-list';

export default { title: '오늘/tag-sentence-list/TagSentenceList' };

const List = ({ items }: { items: readonly TagSentence[] }) => (
  <Box>
    <TagSentenceList
      title="이 기운에서 나온 오늘 문장"
      items={items}
      emptyText="오늘은 이 기운으로 정해진 문장이 없어요."
      diaryLinkLabel="천을귀인 태그가 붙은 일기 보기"
      onDiaryLink={noop}
    />
  </Box>
);

export const TwoSentences = story('문장 두 줄', () => (
  <List
    items={[
      { kindLabel: '보조 문장', text: line('어려울 때 도와주는 사람이 곁에 오는 날이에요.') },
      { kindLabel: '오늘의 질문', text: guideQuestion },
    ]}
  />
));
export const Empty = story('문장 없음', () => <List items={[]} />);
