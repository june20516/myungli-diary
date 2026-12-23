import type { components } from '@/core/api/gen/schema';
import { branches, branchReading, stemReading, stems } from '@/core/l10n/ganji';
import type { Messages } from '@/core/l10n/messages';
import type { LuckLabel } from '@/design/components/saju/luck-label';
import type { LuckGanji } from '@/design/components/saju/luck-pillar';
import type { ExplainContent, PersonalReadingKey } from '@/features/depth/model/depth-content';
import type { GlossaryNames } from '@/features/glossary/model/glossary-names';

type Schemas = components['schemas'];

/** 풀이 시트를 엽니다. 시트가 닫히면 끝납니다. */
export type Explain = (content: ExplainContent) => Promise<unknown>;

export type ChartText = ReturnType<typeof createChartText>;

/**
 * 사주 표 칸의 글자(A65). 한자와 독음은 앱이 갖고, 이름은 사전에서 찾습니다. 사전에 이름이 없으면 한자이고, 한자도
 * 없으면 자리를 비웁니다. 용어의 키를 보이지 않습니다.
 */
export function createChartText({
  chart,
  names,
  messages,
  explain,
}: {
  chart: Schemas['Chart'];
  /** 아직 받지 못했으면 없습니다. */
  names: GlossaryNames | undefined;
  messages: Messages;
  explain: Explain;
}) {
  const hanjaOf = (category: string, value: string) => names?.hanjaOf(`${category}.${value}`);
  const nameOf = (category: string, value: string): string | undefined =>
    names?.valueName(category, value) ?? hanjaOf(category, value) ?? undefined;

  /** 칸의 용어를 풀이합니다. 그 "근거 보기"는 누른 칸의 개인 해석입니다(A58). */
  const explainCell = (termId: string, personal: PersonalReadingKey) =>
    explain({
      kind: 'term',
      termId,
      origin: {
        slotId: 'evidence-sheet.personal.body',
        subject: { kind: 'chart', opened: chart, personal },
      },
    });

  const stemText = (stem: Schemas['Stem']) => `${stems[stem].hanja} ${stemReading(messages, stem)}`;
  const branchText = (branch: Schemas['Branch']) =>
    `${branches[branch].hanja} ${branchReading(messages, branch)}`;
  const join = (parts: readonly (string | undefined)[]) =>
    parts.filter(Boolean).join(messages.a11yListSeparator);

  return {
    messages,
    names,
    explain,
    explainCell,
    nameOf,
    stemText,
    branchText,
    /** 읽는 글을 잇습니다. 없는 것은 건너뜁니다. */
    join,
    elementName: (element: Schemas['FiveElement']) => nameOf('element', element),

    /** 간지의 한자와 독음을 읽는 글. */
    ganjiText: ({ stem, branch }: Schemas['Pillar']) => join([stemText(stem), branchText(branch)]),

    /** 칸의 라벨. 사전에 이름이 있을 때만 누를 수 있습니다. */
    label(category: string, value: string, personal: PersonalReadingKey): LuckLabel | undefined {
      const name = names?.valueName(category, value);
      if (name) {
        return { text: name, onPress: () => explainCell(`${category}.${value}`, personal) };
      }
      const hanja = hanjaOf(category, value);
      return hanja ? { text: hanja } : undefined;
    },
  };
}

export const luckGanjiOf = ({ stem, branch }: Schemas['Pillar']): LuckGanji => ({
  stem: stems[stem],
  branch: branches[branch],
});

/** 앱이 가진 글로 된 설명. */
export const uiExplanation = (
  title: string,
  body: string,
  attachment?: Extract<ExplainContent, { kind: 'sentence' }>['attachment'],
): ExplainContent => ({
  kind: 'sentence',
  title,
  body: { segments: [{ text: body }] },
  attachment,
});

/**
 * 만세력 기준 줄의 일간: `庚(경금)`. 이름과 독음 가운데 무엇을 쓸지는 언어의 원고가 정합니다(W75). 이름이 없으면
 * 괄호가 비지 않게 독음을 이름으로도 줍니다(A145 ②).
 */
export function dayMasterText(
  messages: Messages,
  stem: Schemas['Stem'],
  name: string | null | undefined,
): string {
  const reading = stemReading(messages, stem);
  const suffix = messages.sajuChartManseBasisStemSuffix({ stemName: name || reading, reading });
  return `${stems[stem].hanja}${suffix}`;
}
