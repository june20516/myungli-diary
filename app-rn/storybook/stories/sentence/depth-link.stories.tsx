import { SheetContent } from '../../sheet-content';
import { Box, noop, story } from '../../story';

import { line } from './sample';

import { useMessages } from '@/core/l10n/messages-context';
import {
  EvidenceSheetBody,
  type EvidenceSheetBodyProps,
} from '@/design/components/depth/evidence-sheet-body';
import {
  EvidenceHeadRow,
  EvidenceLink,
  EvidenceUnlockedContext,
  PageLink,
} from '@/design/components/sentence/depth-link';
import { AppText } from '@/design/text/app-text';

export default { title: '문장/depth-link' };

const evidence = { subject: '식신', onPress: noop };

export const InlineEnd = story('inline-end', () => <EvidenceLink {...evidence} />);

// 글자 링크가 없고 시트 머리 오른쪽 끝 아이콘입니다(V130).
export const HeadEnd = story('head-end', () => (
  <Box width="100%">
    <EvidenceHeadRow
      head={<AppText type="title">식신</AppText>}
      headLine={{ type: 'title' }}
      link={evidence}
    />
  </Box>
));

export const Navigate = story('navigate', () => <PageLink label="계산 기준 보기" onPress={noop} />);

export const IconUnlocked = story('근거 아이콘 열린 날(icon.unlocked)', () => (
  <EvidenceUnlockedContext value>
    <EvidenceLink subject="총운" onPress={noop} />
  </EvidenceUnlockedContext>
));

const SHEET_HEIGHT = 640;

function Evidence(props: Partial<EvidenceSheetBodyProps> & Pick<EvidenceSheetBodyProps, 'access'>) {
  const messages = useMessages();
  return (
    <Box width="100%" height={SHEET_HEIGHT}>
      <SheetContent>
        <EvidenceSheetBody
          title="식신"
          sections={{ basis: {}, source: {} }}
          unlockTag={messages.evidenceSheetUnlockUntilTime({ time: '오후 2:00' })}
          onWatchAd={noop}
          onPass={noop}
          {...props}
        />
      </SheetContent>
    </Box>
  );
}

const opened = {
  basis: {
    texts: [
      line('일간을 돕는 오행이 부족해 그 오행을 용신으로 봤어요.'),
      line('일간을 돕는 기운이라 용신으로 판정했어요.'),
    ],
  },
  source: {
    texts: [
      line('식신이 살을 다스리면 복과 수명이 길다는 뜻이에요.\n食神制殺, 福壽綿長.\n원전 「대목」'),
      line(
        '오행마다 바른 빛깔이 있다는 뜻이에요.\n推其形色，則水黑、火赤、木青、土黄，此正色也。\n원전 「대목」',
      ),
    ],
  },
};

export const Locked = story('근거 시트 locked', () => <Evidence access="locked" />);
export const LockedNoAd = story('근거 시트 lockedNoAd', () => <Evidence access="lockedNoAd" />);
export const Unlocking = story('근거 시트 unlocking', () => <Evidence access="unlocking" />);
export const Unlocked = story('근거 시트 unlocked', () => (
  <Evidence access="unlocked" sections={opened} />
));
export const Loading = story('근거 시트 다시 받는 중(loading)', () => (
  <Evidence access="unlocking" title="오늘 풀이의 근거" unlockTag={undefined} loading />
));
export const WithoutBody = story('근거 시트 unlocked, 본문 없음(A22)', () => (
  <Evidence access="unlocked" title="오늘 풀이의 근거" unlockTag={undefined} sections={{}} />
));
