import { globSync } from 'node:fs';
import { join } from 'node:path';

import type { StoryObj } from '@storybook/react-native';
import { act, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { Catalog } from '../../storybook/preview';
import { widgetbookSlugOf } from '../../storybook/story';
import cases from '../../tool/baseline/widgetbook-cases.json';

const root = join(__dirname, '../..');

type StoryFile = { default: { title: string } } & Record<string, StoryObj>;

const stories = globSync('storybook/stories/**/*.stories.tsx', { cwd: root }).flatMap((path) => {
  const { default: meta, ...exports } = jest.requireActual<StoryFile>(join(root, path));
  return Object.values(exports).map(({ name = '', render: draw }) => ({
    path: `${meta.title}/${name}`,
    Story: draw as () => ReactElement,
  }));
});

/** 아직 옮기지 않은 컴포넌트. `explain-sheet`는 오늘 화면과 함께 옮깁니다(#1775). */
const NOT_YET = '문장/explain-sheet';

test('Widgetbook의 화면마다 같은 이름의 이야기가 있습니다', () => {
  expect(stories.map(({ path }) => widgetbookSlugOf(path)).sort()).toEqual(
    cases.filter((path) => !path.startsWith(NOT_YET)).sort(),
  );
});

describe('이야기가 오류 없이 그려집니다', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  test.each(stories)('$path', async ({ Story }) => {
    await render(
      <Catalog>
        <Story />
      </Catalog>,
    );
    await act(() => {
      jest.runOnlyPendingTimers();
    });
    expect(screen.toJSON()).not.toBeNull();
    await screen.unmount();
  });
});
