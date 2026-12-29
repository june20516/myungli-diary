import { useQuery, useQueryClient } from '@tanstack/react-query';

import { AccountEvidenceSheet } from './account-evidence-sheet';
import type { AccountServices } from './account-services';
import { useAppServices } from './app-services-context';
import { useOpenScreen } from './use-open-screen';

import { taggedPathOf } from '@/core/ia/dated-path';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import { useSheets } from '@/design/components/frame/sheet-host';
import type { EvidenceRequest, ExplainContent } from '@/features/depth/model/depth-content';
import { isEmptyExplanation, termExplanationOf } from '@/features/depth/model/term-explanation';
import { ExplainSheet, type ExplainSheetProps } from '@/features/depth/presentation/explain-sheet';
import { glossaryOptions } from '@/features/glossary/application/glossary-query';
import { type OpenedTag, TagSheet } from '@/features/today/presentation/tag-sheet';

export interface DepthSheets {
  readonly explain: (content: ExplainContent) => Promise<unknown>;
  readonly evidence: (request: EvidenceRequest) => Promise<unknown>;
  readonly tag: (opened: OpenedTag) => Promise<unknown>;
}

/** 풀이, 근거, 사주 기운 시트를 엽니다. 시트가 닫히면 끝납니다. */
export function useDepthSheets(account: AccountServices): DepthSheets {
  const sheets = useSheets();
  const openScreen = useOpenScreen();
  const client = useQueryClient();
  const messages = useMessages();
  const names = glossaryOptions(account.glossary, useLanguage());

  const evidence = (request: EvidenceRequest) =>
    sheets.open({
      size: 'full',
      label: messages.evidenceSheetTitle,
      screenId: 'evidence-sheet',
      content: (close) => (
        <AccountEvidenceSheet
          account={account}
          request={request}
          onClose={close}
          onPass={() => {
            openScreen('ad-free');
          }}
        />
      ),
    });

  /** 시트를 닫고 그 태그의 일기를 모아 봅니다. */
  const tagDiaryFrom = (close: () => void) => (tag: string) => {
    close();
    openScreen('tag-diary', taggedPathOf(tag));
  };

  return {
    evidence,
    explain: (content) => {
      const known = client.getQueryData(names.queryKey);
      if (content.kind === 'term' && content.origin && known) {
        const explanation = termExplanationOf(content, known);
        // 이름과 근거 아이콘만 남을 시트 대신 근거를 바로 엽니다(A130).
        if (explanation && isEmptyExplanation(explanation)) {
          return evidence({ origin: content.origin });
        }
      }
      return sheets.open({
        size: 'half',
        label: messages.depthExplain,
        screenId: 'explain-sheet',
        content: (close) => (
          <GlossaryExplainSheet
            account={account}
            content={content}
            onEvidence={(origin) => void evidence({ origin })}
            onTagDiary={tagDiaryFrom(close)}
          />
        ),
      });
    },
    tag: (opened) =>
      sheets.open({
        size: 'half',
        label: messages.todayFeaturedTitle,
        screenId: 'tag-sheet',
        content: (close) => (
          <TagSheet
            opened={opened}
            onEvidence={(request) => void evidence(request)}
            onTagDiary={tagDiaryFrom(close)}
          />
        ),
      }),
  };
}

/** 사전을 받아 그리는 풀이 시트. */
function GlossaryExplainSheet({
  account,
  ...props
}: { account: AccountServices } & Pick<
  ExplainSheetProps,
  'content' | 'onEvidence' | 'onTagDiary'
>) {
  const { reportDictionaryGaps } = useAppServices();
  const names = useQuery(glossaryOptions(account.glossary, useLanguage()));
  return (
    <ExplainSheet
      {...props}
      names={names}
      onRetry={names.refetch}
      onMissingTerm={(termId) => {
        reportDictionaryGaps([termId]);
      }}
    />
  );
}
