import { Fragment, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { SkeletonBone } from '../../elements/skeleton-bone';
import { ListDivider } from '../../elements/surfaces';
import { InkPressable } from '../../interaction/ink-pressable';
import { AppText, TextSpan } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { radii, space } from '../../tokens/gen/tokens';
import { BreathingDots } from '../action/breathing-dots';
import { EmptyState } from '../feedback/empty-state';
import { ErrorState } from '../feedback/error-state';
import { LiveAnnouncement } from '../feedback/live-announcement';
import { SKELETON_DELAY, SkeletonBlock } from '../feedback/skeleton';

import { TextField } from './text-field';

import type { AppError } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import type { SlotId } from '@/core/ia/ia';
import type { AppLanguage } from '@/core/l10n/messages';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';

export type City = components['schemas']['City'];

/** 도시 검색의 치수와 구분자(`city-search`). */
export const citySearch = {
  resultsGap: space.s12,
  rowMinHeight: 56,
  rowPaddingX: space.s16,
  regionJoin: { ko: ', ', en: ', ', ja: '、' } satisfies Record<AppLanguage, string>,
  skeletonRows: 3,
} as const;

/** 검색 결과. 다시 받는 동안에는 `cities`에 앞의 결과를 남깁니다. */
export interface CityResults {
  readonly cities: readonly City[] | undefined;
  readonly error: AppError | null;
  readonly isFetching: boolean;
}

/**
 * 도시 검색과 결과 목록(`city-search`). 스크롤은 화면이 갖습니다.
 *
 * 다시 받는 동안 앞의 줄을 그대로 두어, 글자를 칠 때마다 목록의 높이가 바뀌지 않게 합니다.
 */
export function CitySearch({
  label,
  placeholder,
  onChangeQuery,
  results,
  onSelect,
  savingCityId,
  emptyBody,
  onRetry,
  skeletonDelay = SKELETON_DELAY,
  slotIds = {},
}: {
  label: string;
  placeholder?: string;
  onChangeQuery: (query: string) => void;
  /** 없으면(아직 찾지 않음) 결과 자리도 없습니다. */
  results?: CityResults | undefined;
  onSelect: (city: City) => void;
  /** 고른 뒤 저장을 기다리는 도시. 그 줄 끝에 점이 숨 쉬고, 어느 줄도 누를 수 없습니다. */
  savingCityId?: string | undefined;
  emptyBody: string;
  onRetry: () => void;
  skeletonDelay?: number;
  slotIds?: { field?: SlotId; empty?: SlotId };
}) {
  const [query, setQuery] = useState('');
  return (
    <View>
      <TextField
        label={label}
        placeholder={placeholder}
        slotId={slotIds.field}
        leadingIcon="magnifyingGlass"
        value={query}
        onChangeText={(text) => {
          setQuery(text);
          onChangeQuery(text);
        }}
      />
      {results && (
        <View testID="city-search-results" style={styles.results}>
          <Results
            {...results}
            query={query.trim()}
            onSelect={onSelect}
            savingCityId={savingCityId}
            emptyBody={emptyBody}
            emptySlotId={slotIds.empty}
            onRetry={onRetry}
            skeletonDelay={skeletonDelay}
          />
        </View>
      )}
    </View>
  );
}

function Results({
  cities,
  error,
  isFetching,
  query,
  onSelect,
  savingCityId,
  emptyBody,
  emptySlotId,
  onRetry,
  skeletonDelay,
}: CityResults & {
  query: string;
  onSelect: (city: City) => void;
  savingCityId: string | undefined;
  emptyBody: string;
  emptySlotId: SlotId | undefined;
  onRetry: () => void;
  skeletonDelay: number;
}) {
  const { colors } = useTheme();
  const { citySearchResults } = useMessages();
  if (error && !isFetching) return <ErrorState error={error} onRetry={onRetry} isInline />;
  // 앞의 결과가 비어 있었으면, 다시 받는 동안 "찾는 도시가 없어요"가 깜빡이지 않게 skeleton을 보입니다.
  if (!cities || (cities.length === 0 && isFetching)) {
    return (
      <SkeletonBlock delay={skeletonDelay}>
        <View style={styles.bones}>
          {Array.from({ length: citySearch.skeletonRows }, (_, index) => (
            <SkeletonBone
              key={index}
              index={index}
              height={citySearch.rowMinHeight}
              borderRadius={radii.md}
            />
          ))}
        </View>
      </SkeletonBlock>
    );
  }
  if (cities.length === 0) return <EmptyState body={emptyBody} testID={emptySlotId} isInline />;
  return (
    <View>
      <LiveAnnouncement role="status" label={citySearchResults({ count: cities.length })} />
      <View style={[styles.card, { backgroundColor: colors.bgSheet }]}>
        {cities.map((city, index) => (
          <Fragment key={city.id}>
            {index > 0 && <ListDivider />}
            <CityRow
              city={city}
              query={query}
              isSaving={city.id === savingCityId}
              onPress={
                savingCityId === undefined
                  ? () => {
                      onSelect(city);
                    }
                  : undefined
              }
            />
          </Fragment>
        ))}
      </View>
    </View>
  );
}

function CityRow({
  city,
  query,
  isSaving,
  onPress,
}: {
  city: City;
  query: string;
  isSaving: boolean;
  onPress: (() => void) | undefined;
}) {
  const { colors } = useTheme();
  const { actionBusy } = useMessages();
  const region = regionLineOf(city, useLanguage());
  const label = [city.name, ...(region ? [region] : []), ...(isSaving ? [actionBusy] : [])];
  return (
    <InkPressable
      testID={`city-${city.id}`}
      accessibilityLabel={label.join(', ')}
      onPress={onPress}
      disabled={!onPress}
      style={styles.row}
    >
      <View style={styles.names}>
        <CityName name={city.name} query={query} />
        {region !== '' && (
          <AppText type="captionMd" color={colors.textSecondary}>
            {region}
          </AppText>
        )}
      </View>
      {isSaving && <BreathingDots color={colors.textSecondary} />}
    </InkPressable>
  );
}

/** 도시 이름. 검색어와 맞는 첫 부분을 굵게 씁니다. */
function CityName({ name, query }: { name: string; query: string }) {
  const match = matchOf(name, query);
  if (!match) return <AppText type="bodyUi">{name}</AppText>;
  const { before, matched, after } = match;
  return (
    <AppText type="bodyUi">
      {before}
      <TextSpan weight="600">{matched}</TextSpan>
      {after}
    </AppText>
  );
}

/** 이름에서 검색어와 맞는 첫 부분. 대소문자는 가리지 않습니다. */
export function matchOf(
  name: string,
  query: string,
): { before: string; matched: string; after: string } | undefined {
  const lowerName = name.toLowerCase();
  const lowerQuery = query.toLowerCase();
  // 소문자로 바꿀 때 길이가 달라지는 글자가 있으면 자리가 어긋납니다.
  if (query === '' || lowerName.length !== name.length) return undefined;
  const start = lowerName.indexOf(lowerQuery);
  if (start < 0) return undefined;
  const end = start + lowerQuery.length;
  return { before: name.slice(0, start), matched: name.slice(start, end), after: name.slice(end) };
}

/** "행정 구역, 나라 이름". 이름이 없으면 빈 글이고, 나라 코드는 쓰지 않습니다. */
export const regionLineOf = (
  { regionName = '', countryName }: Pick<City, 'regionName' | 'countryName'>,
  language: AppLanguage,
): string =>
  [regionName, countryName]
    .map((name) => name.trim())
    .filter((name) => name !== '')
    .join(citySearch.regionJoin[language]);

const styles = StyleSheet.create({
  results: { marginTop: citySearch.resultsGap },
  bones: { gap: space.s8 },
  card: { borderRadius: radii.md, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
    minHeight: citySearch.rowMinHeight,
    paddingHorizontal: citySearch.rowPaddingX,
    paddingVertical: space.s8,
  },
  names: { flex: 1 },
});
