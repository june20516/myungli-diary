import { SheetContent } from '../../sheet-content';
import { Box, noop, story } from '../../story';

import { line } from './sample';

import {
  ExplainSheetBody,
  type ExplainSheetBodyProps,
} from '@/design/components/depth/explain-sheet-body';

export default { title: '문장/explain-sheet 내용' };

const meaning = line('내가 낳은 것을 표현하는 기운이에요.');
const Sheet = (props: Partial<ExplainSheetBodyProps>) => (
  <Box width="100%" height={300}>
    <SheetContent>
      <ExplainSheetBody title="식신" {...props} />
    </SheetContent>
  </Box>
);

export const Full = story('한자·뜻·이유 있음', () => (
  <Sheet
    hanja="食神"
    meaning={meaning}
    todayReason={line('오늘은 월지와 닿아 말문이 트이기 쉬워요.')}
    onEvidence={noop}
  />
));
export const TitleOnly = story('제목만(사전에 한자·뜻이 없고 오늘 화면 밖에서 열었을 때)', () => (
  <Sheet onEvidence={noop} />
));
export const NoEvidence = story('근거 보기 없음(그날 시트에서 열었을 때)', () => (
  <Sheet meaning={meaning} />
));
