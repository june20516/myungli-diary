import { useState } from 'react';

import { noop } from '../../story';

import { type City, type CityResults, CitySearch } from '@/design/components/input/city-search';

const cities: readonly City[] = [
  {
    id: '1835848',
    name: 'Seoul',
    country: 'KR',
    countryName: 'South Korea',
    timezone: 'Asia/Seoul',
    longitude: 126.978,
  },
  {
    id: '1838524',
    name: 'Busan',
    country: 'KR',
    countryName: 'South Korea',
    regionName: 'Busan',
    timezone: 'Asia/Seoul',
    longitude: 129.0756,
  },
  {
    id: '5391959',
    name: 'San Francisco',
    country: 'US',
    countryName: 'United States',
    regionName: 'California',
    timezone: 'America/Los_Angeles',
    longitude: -122.4194,
  },
  {
    id: '2643743',
    name: 'London',
    country: 'GB',
    countryName: 'United Kingdom',
    regionName: 'England',
    timezone: 'Europe/London',
    longitude: -0.1276,
  },
];

const waiting: CityResults = { cities: undefined, error: null, isFetching: true };

const found = (query: string): CityResults => ({
  cities: cities.filter(({ name }) => name.toLowerCase().includes(query)),
  error: null,
  isFetching: false,
});

/** 쳐서 걸러지는 도시 검색. `isSaving`이면 누른 줄이 저장 중이 됩니다. */
export function CitySearchDemo({ isLoading = false, isSaving = false }) {
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<string>();
  const needle = query.trim().toLowerCase();
  const results = isLoading ? waiting : found(needle);
  return (
    <CitySearch
      label="도시 이름"
      placeholder="예: Seoul"
      onChangeQuery={setQuery}
      results={needle === '' ? undefined : results}
      onSelect={({ id }) => {
        setPicked(id);
      }}
      savingCityId={isSaving ? picked : undefined}
      emptyBody="찾는 도시가 없어요."
      onRetry={noop}
    />
  );
}
