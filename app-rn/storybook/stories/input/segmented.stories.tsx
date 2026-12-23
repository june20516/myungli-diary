import { useState } from 'react';

import { Box, story } from '../../story';

import { Segmented, type SegmentedItem } from '@/design/components/input/segmented';

export default { title: '입력/segmented' };

type Labels =
  | readonly [string, string]
  | readonly [string, string, string]
  | readonly [string, string, string, string];

const itemOf = (label: string): SegmentedItem<string> => ({ value: label, label });

function Choice({
  labels: [first, second, ...rest],
  startsEmpty = false,
  isDisabled = false,
}: {
  labels: Labels;
  startsEmpty?: boolean;
  isDisabled?: boolean;
}) {
  const [selected, setSelected] = useState(startsEmpty ? null : first);
  const [third, fourth] = rest.map(itemOf);
  const pair = [itemOf(first), itemOf(second)] as const;
  const triple = third && ([...pair, third] as const);
  const items = triple ? (fourth ? ([...triple, fourth] as const) : triple) : pair;
  return (
    <Box>
      <Segmented
        label="고르기"
        items={items}
        selected={selected}
        onChange={isDisabled ? undefined : setSelected}
      />
    </Box>
  );
}

export const Two = story('2개', () => <Choice labels={['양력', '음력']} />);
export const Three = story('3개', () => <Choice labels={['여성', '남성', '선택 안 함']} />);
export const Four = story('4개', () => <Choice labels={['1:1', '4:5', '9:16', '16:9']} />);
export const Disabled = story('disabled', () => <Choice labels={['여성', '남성']} isDisabled />);
export const None = story('none · 처음 고르면 스며 나타남', () => (
  <Choice labels={['여성', '남성']} startsEmpty />
));
