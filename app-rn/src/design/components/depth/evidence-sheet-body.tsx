import { type ReactNode, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LockVeil, lockVeilLines } from '../../elements/lock-veil';
import { unlockRule, UnlockMarkRule, UnlockMarkTitle } from '../../elements/unlock-mark';
import { haptics } from '../../interaction/haptics';
import { patterns } from '../../interaction/patterns';
import { UnlockGlint, UnlockGlintScope, useGlintReplaced } from '../../interaction/unlock-glint';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { space } from '../../tokens/gen/tokens';
import { LiveAnnouncement } from '../feedback/live-announcement';
import { SeepPresence } from '../feedback/seep-presence';
import { SkeletonBlock, SkeletonTextLines } from '../feedback/skeleton';
import { sheetFrame } from '../frame/sheet';
import { SheetHeading } from '../frame/sheet-heading';
import { SheetScrollView } from '../frame/sheet-scroll-view';
import { SentenceBlock } from '../sentence/sentence-block';

import { type EvidenceLock, evidenceLockPanel, EvidenceLockPanel } from './evidence-lock-panel';
import { EvidenceSource, sourceLinesOf } from './evidence-source';
import { UnlockTag } from './unlock-tag';

import type { components } from '@/core/api/gen/schema';
import { isBlankText, plainTextOf } from '@/core/api/rendered-text';
import type { SlotId } from '@/core/ia/ia';
import { useMessages } from '@/core/l10n/messages-context';

type RenderedText = components['schemas']['RenderedText'];

/** 근거 시트의 간격(`depth-link` `evidenceSheet`). */
export const evidenceSheet = {
  target: { gapAbove: space.s12, tagGap: space.s8, sentenceGap: space.s8, maxLines: 3 },
  pillarsGap: space.s12,
  unlockTagGap: space.s8,
  section: { gapAbove: space.s24, titleGap: space.s8 },
  /** 같은 구역의 문단 사이. */
  repeatGaps: { basis: space.s12, source: space.s16, personal: 0 },
  skeletonLines: 2,
} as const;

/** 구역마다의 문구와 슬롯, 잠겼을 때의 줄 수. */
export const evidenceSections = {
  basis: {
    message: 'evidenceSheetSectionBasis',
    titleSlot: 'evidence-sheet.section.basis',
    bodySlot: 'evidence-sheet.basis.body',
    lockedLines: lockVeilLines.basis,
  },
  source: {
    message: 'evidenceSheetSectionSource',
    titleSlot: 'evidence-sheet.section.source',
    bodySlot: 'evidence-sheet.source.quote',
    lockedLines: lockVeilLines.source,
  },
  personal: {
    message: 'evidenceSheetSectionPersonal',
    titleSlot: 'evidence-sheet.section.personal',
    bodySlot: 'evidence-sheet.personal.body',
    lockedLines: lockVeilLines.personal,
  },
} as const satisfies Record<
  string,
  { titleSlot: SlotId; bodySlot: SlotId; [key: string]: unknown }
>;

export type EvidenceSectionKind = keyof typeof evidenceSections;

/** 근거를 볼 수 있는지. 잠겼으면 왜, 어디까지 왔는지입니다. */
export type EvidenceAccess = EvidenceLock | 'unlocked';

/** 구역 하나의 내용. 잠겼을 때는 문단이 와도 그리지 않습니다(D60). */
export interface EvidenceSectionContent {
  /** 문단들. 열렸는데 비면 구역을 그리지 않습니다. */
  readonly texts?: readonly RenderedText[];
  /** 잠겼을 때 또렷하게 보일 앞부분. */
  readonly lead?: RenderedText | undefined;
  /** 열렸는데 문단이 없을 때의 안내. 있으면 구역이 남습니다. */
  readonly emptyText?: string | undefined;
}

export interface EvidenceSheetBodyProps {
  access: EvidenceAccess;
  title: string;
  /** 그 문장을 정한 태그. 누를 수 없는 `HanjaTag`입니다. */
  targetTags?: readonly ReactNode[];
  /** 근거를 묻는 문장. */
  target?: RenderedText | undefined;
  /** 원국표. 잠기지 않습니다. */
  pillars?: ReactNode;
  /**
   * 이 시트에 있는 구역. 열린 뒤 없을 구역은 잠겼을 때도 넘기지 않습니다(A58). 예: 사주 표의 칸에서 열면
   * `personal` 하나입니다.
   */
  sections: Partial<Record<EvidenceSectionKind, EvidenceSectionContent>>;
  /** 언제까지 열려 있는지. 다 받은 열린 시트에서만 보입니다. */
  unlockTag?: string | undefined;
  /** 응답을 (다시) 받는 중. 구역의 문단 자리가 skeleton입니다. */
  loading?: boolean;
  onWatchAd?: (() => void) | undefined;
  onPass?: (() => void) | undefined;
}

const sectionOrder = ['basis', 'source', 'personal'] as const;

/**
 * 근거 시트의 내용(`depth-link` `evidenceSheet`). 제목, 대상 문장, 원국표는 늘 보이고, 그 아래 구역들은 볼 수 있을
 * 때만 본문이 보입니다. 잠겼으면 안내가 시트 아래에 고정됩니다.
 *
 * 시트가 열려 있는 동안 잠김이 풀리면 안내가 스며 사라지고 구역마다 한 번 스며 나타나며, 햅틱과 알림이 한 번
 * 옵니다.
 */
export function EvidenceSheetBody({
  access,
  title,
  targetTags = [],
  target,
  pillars,
  sections,
  unlockTag,
  loading = false,
  onWatchAd,
  onPass,
}: EvidenceSheetBodyProps) {
  const { evidenceSheetA11yUnlocked } = useMessages();
  const { justUnlocked, lastLock } = useUnlockMoment(access);
  const isUnlocked = access === 'unlocked';
  const showsUnlocked = isUnlocked && !loading;
  const section = (kind: EvidenceSectionKind) => {
    const content = sections[kind];
    if (!content || (showsUnlocked && isLeftOut(content))) return null;
    const drawn = <Section kind={kind} isUnlocked={isUnlocked} loading={loading} {...content} />;
    return (
      <View key={kind} style={styles.section}>
        {justUnlocked ? (
          <SeepPresence present style={styles.seepingSection}>
            {drawn}
          </SeepPresence>
        ) : (
          drawn
        )}
      </View>
    );
  };
  return (
    <>
      <SheetScrollView testID="evidence-sheet.scroll" bleedX={sheetFrame.paddingX}>
        <UnlockGlintScope
          isEnabled={showsUnlocked}
          firstDelay={justUnlocked ? patterns.appearSeep.duration : 0}
        >
          <TitleLine title={title} unlockTag={showsUnlocked ? unlockTag : undefined} />
          <Target tags={targetTags} sentence={target} />
          {pillars !== undefined && <View style={styles.pillars}>{pillars}</View>}
          {sectionOrder.map(section)}
        </UnlockGlintScope>
      </SheetScrollView>
      <SeepPresence present={!isUnlocked} style={styles.lockPanel}>
        <EvidenceLockPanel lock={lastLock} onWatchAd={onWatchAd} onPass={onPass} />
      </SeepPresence>
      {justUnlocked && (
        // 스크롤해도 남도록 스크롤 밖에, 자리를 차지하지 않게 둡니다.
        <LiveAnnouncement
          testID="evidence-sheet.a11y.unlocked"
          role="status"
          label={evidenceSheetA11yUnlocked}
          style={styles.announcement}
        />
      )}
    </>
  );
}

/** 열렸는데 보일 것이 없는 구역인지(A22). */
const isLeftOut = ({ texts = [], emptyText }: EvidenceSectionContent): boolean =>
  texts.length === 0 && emptyText === undefined;

/** 열려 있는 시트에서 잠김이 풀렸는지와, 안내가 사라지는 동안 그릴 마지막 잠김 상태. */
function useUnlockMoment(access: EvidenceAccess) {
  const [last, setLast] = useState(access);
  const [justUnlocked, setJustUnlocked] = useState(false);
  const [lastLock, setLastLock] = useState<EvidenceLock>(access === 'unlocked' ? 'locked' : access);
  if (access !== last) {
    setLast(access);
    setJustUnlocked(access === 'unlocked');
    if (access !== 'unlocked') setLastLock(access);
  }
  useEffect(() => {
    if (justUnlocked) haptics.light();
  }, [justUnlocked]);
  return { justUnlocked, lastLock };
}

/** 시트 제목과 열림 꼬리표. 한 줄에 들어가지 않으면 꼬리표가 제목 아래로 내려갑니다. */
const TitleLine = ({ title, unlockTag }: { title: string; unlockTag: string | undefined }) => (
  <View testID="evidence-sheet.title-line" style={styles.titleLine}>
    <SheetHeading topGap={0}>
      <AppText testID="evidence-sheet.sheet.title" type="title">
        {title}
      </AppText>
    </SheetHeading>
    {unlockTag !== undefined && (
      <View style={styles.unlockTag}>
        <UnlockTag>{unlockTag}</UnlockTag>
      </View>
    )}
  </View>
);

/** 무엇의 근거인지: 그 문장을 정한 태그와 문장. */
function Target({
  tags,
  sentence,
}: {
  tags: readonly ReactNode[];
  sentence: RenderedText | undefined;
}) {
  const { colors } = useTheme();
  const hasTags = tags.length > 0;
  const hasSentence = sentence !== undefined && !isBlankText(sentence);
  if (!hasTags && !hasSentence) return null;
  return (
    <View style={styles.target}>
      {hasTags && (
        <View testID="evidence-sheet.target.tags" style={styles.targetTags}>
          {tags}
        </View>
      )}
      {hasSentence && (
        <AppText
          testID="evidence-sheet.target.body"
          type="captionLg"
          color={colors.textSecondary}
          hanjaFallback
          numberOfLines={evidenceSheet.target.maxLines}
        >
          {plainTextOf(sentence)}
        </AppText>
      )}
    </View>
  );
}

/** 구역 하나. 제목은 잠겨도 또렷합니다. */
function Section({
  kind,
  isUnlocked,
  loading,
  texts = [],
  lead,
  emptyText,
}: EvidenceSectionContent & {
  kind: EvidenceSectionKind;
  isUnlocked: boolean;
  loading: boolean;
}) {
  const { colors } = useTheme();
  const messages = useMessages();
  const { message, titleSlot, bodySlot, lockedLines } = evidenceSections[kind];
  const title = messages[message];

  if (loading) {
    return (
      <View style={styles.titleAndBody}>
        <SectionTitle slot={titleSlot}>{title}</SectionTitle>
        <SkeletonBlock testID="evidence-sheet.section.skeleton" delay={0}>
          <SkeletonTextLines lines={evidenceSheet.skeletonLines} type="sentenceBody" />
        </SkeletonBlock>
      </View>
    );
  }
  if (!isUnlocked) {
    const clearLead = kind === 'source' && lead ? sourceLinesOf(lead).meaning : lead;
    return (
      <View testID={bodySlot}>
        <LockVeil
          title={title}
          stateLabel={messages.evidenceSheetA11yLocked}
          lines={lockedLines}
          testID="evidence-sheet.a11y.locked"
          {...(clearLead && { lead: clearLead })}
        />
      </View>
    );
  }
  return (
    <UnlockedSection>
      <GlintTitle slot={titleSlot}>{title}</GlintTitle>
      {texts.length === 0 ? (
        <AppText type="bodyUi" color={colors.textSecondary}>
          {emptyText}
        </AppText>
      ) : (
        <View style={{ gap: evidenceSheet.repeatGaps[kind] }}>
          {texts.map((text, index) => (
            <GlintBody key={index}>
              <View testID={bodySlot}>
                {kind === 'source' ? (
                  <EvidenceSource text={text} />
                ) : (
                  <SentenceBlock variant="body" text={text} />
                )}
              </View>
            </GlintBody>
          ))}
        </View>
      )}
    </UnlockedSection>
  );
}

function SectionTitle({ slot, children }: { slot: SlotId; children: string }) {
  const { colors } = useTheme();
  return (
    <AppText testID={slot} type="labelMd" color={colors.textSecondary}>
      {children}
    </AppText>
  );
}

/** 반짝이는 구역 제목. 동작 줄이기면 열림 색 글자입니다. */
const GlintTitle = ({ slot, children }: { slot: SlotId; children: string }) =>
  useGlintReplaced() ? (
    <View testID={slot}>
      <UnlockMarkTitle type="labelMd">{children}</UnlockMarkTitle>
    </View>
  ) : (
    <UnlockGlint>
      <SectionTitle slot={slot}>{children}</SectionTitle>
    </UnlockGlint>
  );

const GlintBody = ({ children }: { children: ReactNode }) =>
  useGlintReplaced() ? children : <UnlockGlint>{children}</UnlockGlint>;

/** 열린 구역. 동작 줄이기면 왼쪽에 열림 색 세로선을 둡니다. */
function UnlockedSection({ children }: { children: ReactNode }) {
  const section = <View style={styles.titleAndBody}>{children}</View>;
  return useGlintReplaced() ? <UnlockMarkRule>{section}</UnlockMarkRule> : section;
}

const styles = StyleSheet.create({
  titleLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: evidenceSheet.unlockTagGap,
  },
  unlockTag: { maxWidth: '100%' },
  target: { marginTop: evidenceSheet.target.gapAbove, gap: evidenceSheet.target.sentenceGap },
  targetTags: { flexDirection: 'row', flexWrap: 'wrap', gap: evidenceSheet.target.tagGap },
  pillars: { marginTop: evidenceSheet.pillarsGap },
  section: { marginTop: evidenceSheet.section.gapAbove },
  // 스미는 층은 제 폭 밖을 자릅니다. 왼쪽 밖의 세로선까지 품게 넓힙니다.
  seepingSection: {
    marginLeft: unlockRule.offsetStart,
    paddingLeft: -unlockRule.offsetStart,
  },
  titleAndBody: { gap: evidenceSheet.section.titleGap },
  // 스미는 층이 안내의 폭을 모두 품도록 여기서 넓힙니다.
  lockPanel: { marginHorizontal: -evidenceLockPanel.bleedX },
  announcement: { position: 'absolute', top: 0, left: 0, width: 1, height: 1 },
});
