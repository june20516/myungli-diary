import { useState } from 'react';

import { Box, story } from '../../story';

import { TextField, textField } from '@/design/components/input/text-field';

export default { title: '입력/text-field' };

function Field(props: {
  label: string;
  placeholder?: string;
  maxLength?: number;
  maxLines?: typeof textField.maxLines;
  hasError?: boolean;
  isDisabled?: boolean;
}) {
  const [value, setValue] = useState('');
  return (
    <Box>
      <TextField value={value} onChangeText={setValue} {...props} />
    </Box>
  );
}

export const Basic = story('기본(눌러서 포커스)', () => (
  <Field label="호칭" placeholder="예: 달" maxLength={10} />
));
export const Failure = story('error', () => <Field label="호칭" hasError />);
export const Disabled = story('disabled', () => <Field label="호칭" isDisabled />);
export const Multiline = story('여러 줄(메모, 6줄까지 늘어남)', () => (
  <Field label="메모" placeholder="메모" maxLength={2000} maxLines={textField.maxLines} />
));
