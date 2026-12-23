import { fireEvent, render, screen, within } from '@testing-library/react-native';
import type { ComponentProps } from 'react';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';

import { OfflineError } from '@/core/api/app-error';
import type { AppLanguage } from '@/core/l10n/messages';
import {
  type City,
  type CityResults,
  CitySearch,
  matchOf,
  regionLineOf,
} from '@/design/components/input/city-search';

const HIDDEN = { includeHiddenElements: true };
const city = (changed: Partial<City>): City => ({
  id: '1835848',
  name: 'Seoul',
  country: 'KR',
  countryName: 'South Korea',
  timezone: 'Asia/Seoul',
  longitude: 126.978,
  ...changed,
});
const seoul = city({});
const busan = city({ id: '1838524', name: 'Busan' });
const newYork = city({
  id: '5128581',
  name: 'New York City',
  country: 'US',
  countryName: 'United States',
  regionName: 'New York',
});

const found = (...cities: City[]): CityResults => ({ cities, error: null, isFetching: false });
const searching = (...cities: City[]): CityResults => ({ cities, error: null, isFetching: true });

const onSelect = jest.fn();
const onRetry = jest.fn();
const onChangeQuery = jest.fn();
beforeEach(() => {
  setFontScale(1);
  jest.clearAllMocks();
});

type Options = Partial<ComponentProps<typeof CitySearch>> & { language?: AppLanguage };
const search = ({ language = 'ko', ...props }: Options = {}) => (
  <DesignHarness language={language}>
    <CitySearch
      label="도시 이름"
      placeholder="예: Seoul"
      onChangeQuery={onChangeQuery}
      onSelect={onSelect}
      emptyBody="찾는 도시가 없어요."
      onRetry={onRetry}
      skeletonDelay={0}
      {...props}
    />
  </DesignHarness>
);
const show = (options?: Options) => render(search(options));
const bones = () => screen.queryAllByTestId('skeleton-bone', HIDDEN);
const rowOf = ({ id }: City) => screen.getByTestId(`city-${id}`);

test('칠 때마다 알리고, 이름에서 맞는 부분만 굵게 씁니다', async () => {
  await show({ results: found(seoul) });
  await fireEvent.changeText(screen.getByLabelText('도시 이름'), 'seo');
  expect(onChangeQuery.mock.calls).toEqual([['seo']]);
  const weights = ['Seo', 'Seoul'].map((text) => flatStyle(screen.getByText(text, HIDDEN)));
  expect(weights[0]).not.toEqual(weights[1]);
});

describe('맞는 부분', () => {
  test('대소문자를 가리지 않고 처음 맞는 곳입니다', () => {
    expect(matchOf('Seoul', 'seo')).toEqual({ before: '', matched: 'Seo', after: 'ul' });
    expect(matchOf('New York City', 'york')).toEqual({
      before: 'New ',
      matched: 'York',
      after: ' City',
    });
  });

  test('검색어가 없거나 맞지 않거나 소문자의 길이가 달라지면 없습니다', () => {
    expect(matchOf('Seoul', '')).toBeUndefined();
    expect(matchOf('Seoul', 'bus')).toBeUndefined();
    expect(matchOf('İzmir', 'zmir')).toBeUndefined();
  });
});

describe('결과 자리', () => {
  test('아직 찾지 않았으면 없습니다', async () => {
    await show();
    expect(screen.queryByTestId('city-search-results')).toBeNull();
  });

  test('처음 찾는 중과, 빈 결과에서 다시 찾는 중에는 skeleton 세 줄입니다', async () => {
    await show({ results: { cities: undefined, error: null, isFetching: true } });
    expect(bones()).toHaveLength(3);
    await screen.rerender(search({ results: searching() }));
    expect(bones()).toHaveLength(3);
    expect(screen.queryByText('찾는 도시가 없어요.')).toBeNull();
  });

  test('다시 찾는 동안 앞의 줄을 그대로 둡니다', async () => {
    await show({ results: found(seoul, busan) });
    await screen.rerender(search({ results: searching(seoul, busan) }));
    expect(bones()).toHaveLength(0);
    expect(rowOf(busan)).toBeTruthy();
  });

  test('없으면 빈 상태입니다', async () => {
    await show({ results: found() });
    expect(screen.getByText('찾는 도시가 없어요.')).toBeTruthy();
  });

  test('빈 상태는 화면 높이가 아니라 내용 높이만큼만 차지합니다', async () => {
    await show({ results: found(), slotIds: { empty: 'birthplace.empty.body' } });
    expect(flatStyle(screen.getByTestId('birthplace.empty.body')).flexGrow).toBeUndefined();
  });

  test('실패하면 다시 시도할 수 있습니다', async () => {
    const error = new OfflineError();
    await show({ results: { cities: undefined, error, isFetching: false } });
    await fireEvent.press(screen.getByRole('button', { name: '다시 시도' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('결과 줄', () => {
  test('지역은 이름으로만 쓰고, 결과 수는 줄과 따로 읽습니다', async () => {
    await show({ results: found(newYork, seoul) });
    expect(rowOf(newYork).props.accessibilityLabel).toBe('New York City, New York, United States');
    expect(rowOf(seoul).props.accessibilityLabel).toBe('Seoul, South Korea');
    expect(screen.queryByText(/US|KR/, HIDDEN)).toBeNull();
    expect(screen.getByLabelText('결과 2개')).toBeTruthy();
  });

  test('지역 이름이 없으면 줄을 그리지 않고 높이는 그대로입니다', async () => {
    const nameless = city({ countryName: ' ' });
    await show({ results: found(nameless) });
    expect(within(rowOf(nameless)).getAllByText(/./, HIDDEN)).toHaveLength(1);
    expect(flatStyle(rowOf(nameless)).minHeight).toBe(56);
  });

  test('언어의 구분자로 잇습니다', async () => {
    const suwon = { regionName: '경기도', countryName: '대한민국' };
    expect(regionLineOf(suwon, 'ko')).toBe('경기도, 대한민국');
    expect(regionLineOf(suwon, 'en')).toBe('경기도, 대한민국');
    expect(regionLineOf(suwon, 'ja')).toBe('경기도、대한민국');
    await show({ results: found(newYork), language: 'ja' });
    expect(screen.getByText('New York、United States', HIDDEN)).toBeTruthy();
  });

  test('누르면 그 도시를 고릅니다', async () => {
    await show({ results: found(seoul, busan) });
    await fireEvent.press(rowOf(busan));
    expect(onSelect.mock.calls).toEqual([[busan]]);
  });
});

test('저장하는 동안 고른 줄에만 점이 숨 쉬고 어느 줄도 누를 수 없습니다', async () => {
  await show({ results: found(seoul, busan) });
  expect(screen.queryByTestId('breathing-dots', HIDDEN)).toBeNull();
  await screen.rerender(search({ results: found(seoul, busan), savingCityId: seoul.id }));
  expect(within(rowOf(seoul)).getByTestId('breathing-dots', HIDDEN)).toBeTruthy();
  expect(within(rowOf(busan)).queryByTestId('breathing-dots', HIDDEN)).toBeNull();
  expect(rowOf(seoul).props.accessibilityLabel).toBe('Seoul, South Korea, 처리 중');
  await fireEvent.press(rowOf(seoul));
  await fireEvent.press(rowOf(busan));
  expect(onSelect).not.toHaveBeenCalled();
  expect(rowOf(busan)).toBeDisabled();
});
