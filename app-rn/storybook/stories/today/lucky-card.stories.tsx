import { SheetContent } from '../../sheet-content';
import { Box, noop, story } from '../../story';

import { line, luckyItems, pairLuckyItems } from './sample';

import { ColorPairSheetBody } from '@/design/components/today/color-pair-sheet-body';
import { type LuckyItem, LuckyCardRow } from '@/design/components/today/lucky-card';
import {
  TimeBand,
  type TimeBandCell,
  type TimeBandProps,
} from '@/design/components/today/time-band';

export default { title: '오늘/lucky-card' };

const SHEET_OPEN_MS = 2000;

/** 시트가 열려 있는 동안을 흉내 냅니다. */
const openForAWhile = () =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, SHEET_OPEN_MS);
  });

const PressableRow = ({ items }: { items: readonly LuckyItem[] }) => (
  <Box>
    <LuckyCardRow items={items} onOpen={openForAWhile} />
  </Box>
);

export const Pressable = story('LuckyCardRow/누르면 열림 테두리(시트는 화면에서 연결)', () => (
  <PressableRow items={luckyItems} />
));
export const DisplayOnly = story('LuckyCardRow/표시 전용(onOpen: null)', () => (
  <Box>
    <LuckyCardRow items={luckyItems} />
  </Box>
));
export const TwoColors = story('LuckyCardRow/색이 둘인 날: 두 칸 알약(D119, V114)', () => (
  <PressableRow items={pairLuckyItems} />
));

export const ColorPairSheet = story('ColorPairSheetBody/색이 둘인 날 행운 색 시트', () => (
  <Box>
    <SheetContent>
      <ColorPairSheetBody
        title="행운 색"
        intro="오늘은 추천 색이 두 개예요"
        sections={[
          {
            element: 'water',
            name: '검정',
            body: line('내 사주의 균형으로 보면 검정이 잘 맞아요.'),
            bodySlotId: 'today.lucky-color.body',
            onEvidence: noop,
          },
          {
            element: 'earth',
            name: '노랑',
            body: line('원전의 해석에 따르면 오늘은 노랑도 어울려요.'),
            bodySlotId: 'today.lucky-color.second.body',
            onEvidence: noop,
          },
        ]}
      />
    </SheetContent>
  </Box>
));

const cellsOf = (period: TimeBandCell['period'], names: string, chosen: string): TimeBandCell[] =>
  Array.from(names, (label) => ({ label, period, isChosen: label === chosen }));
const day = cellsOf('day', '진사오미신유술', '신');
const night = cellsOf('night', '해자축인묘', '축');

const MINUTES_PER_DAY = 1440;

const Band = (props: Omit<TimeBandProps, 'headNames'>) => (
  <Box width={312}>
    <TimeBand headNames={{ day: '낮', night: '밤' }} {...props} />
  </Box>
);

export const DayFirst = story('TimeBand/07:30부터: 낮이 앞', () => (
  <Band
    cells={[...day, ...night]}
    opened="day"
    now={{ fraction: 270 / MINUTES_PER_DAY, label: '지금 12:00' }}
    ticks={{
      start: { time: '07:30' },
      boundary: { time: '21:30' },
      end: { time: '07:30', dayWord: '내일' },
    }}
  />
));
export const NightFirst = story('TimeBand/07:30 전: 밤이 앞', () => (
  <Band
    cells={[...night, ...day]}
    opened="night"
    now={{ fraction: 160 / MINUTES_PER_DAY, label: '지금 00:10' }}
    ticks={{
      start: { time: '21:30', dayWord: '어제' },
      boundary: { time: '07:30' },
      end: { time: '21:30' },
    }}
  />
));
