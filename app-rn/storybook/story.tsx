import type { StoryObj } from '@storybook/react-native';
import type { ReactElement, ReactNode } from 'react';
import { type DimensionValue, View } from 'react-native';

/** 이야기 하나. `제목/이름`이 Widgetbook에서의 경로와 같습니다. */
export const story = (name: string, render: () => ReactElement): StoryObj => ({ name, render });

/** Widgetbook이 경로를 적는 방식. 기준 그림의 이름과 견줄 때 씁니다. */
export const widgetbookSlugOf = (path: string): string => path.toLowerCase().replaceAll(' ', '-');

/** 카드와 줄을 놓는 기본 폭. */
const CARD_WIDTH = 360;

/** 크기가 정해진 자리. */
export const Box = ({
  width = CARD_WIDTH,
  height,
  children,
}: {
  width?: DimensionValue;
  height?: number;
  children: ReactNode;
}) => <View style={{ width, height }}>{children}</View>;

/** 눌러도 하는 일이 없는 자리. */
export const noop = () => undefined;
