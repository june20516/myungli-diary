import type { components } from '@/core/api/gen/schema';
import type { Messages } from '@/core/l10n/messages';
import { dayKindName } from '@/core/l10n/saju-labels';
import type { DiaryDayKind } from '@/design/components/diary/diary-row';
import { DayKindTag, HanjaTag, type HanjaTagProps } from '@/design/components/sentence/hanja-tag';
import type { ExplainContent } from '@/features/depth/model/depth-content';
import { tagContentOf } from '@/features/glossary/application/tag-content';
import type { GlossaryNames } from '@/features/glossary/model/glossary-names';

type Schemas = components['schemas'];

/** 풀이 시트를 엽니다. 시트가 닫히면 끝납니다. */
export type Explain = (content: ExplainContent) => Promise<unknown>;

/** 날의 성격 태그. 누르면 뜻만 보이고, 모아 보는 링크는 없습니다(V73, V81). */
export function dayKindTagOf(
  kind: Schemas['DayKind'],
  messages: Messages,
  explain: Explain,
): DiaryDayKind {
  const tag = { kind, label: dayKindName(messages, kind) };
  return {
    ...tag,
    onPress: () =>
      explain({ kind: 'term', termId: `day_kind.${kind}`, head: <DayKindTag {...tag} /> }),
  };
}

/** 일기의 사주 기운 태그들. 누르면 뜻과, 그 태그의 일기를 모아 보는 링크가 보입니다. 사전을 받기 전에는 없습니다. */
export const diaryTagsOf = (
  tags: readonly Schemas['Tag'][],
  names: GlossaryNames | undefined,
  explain: Explain,
): HanjaTagProps[] =>
  tags.flatMap(({ key }) => {
    const tag = names && tagContentOf(key, names);
    if (!tag) return [];
    return {
      ...tag,
      onPress: () =>
        explain({
          ...{ kind: 'term', termId: `tag.${key}`, diaryTag: key },
          head: <HanjaTag {...tag} />,
        }),
    };
  });
