import { renderHook } from '@testing-library/react-native';
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollViewInstance } from 'react-native';

import { useStickToEnd } from '@/design/interaction/use-stick-to-end';

const VIEWPORT = 600;
const CONTENT = 1000;
const END = CONTENT - VIEWPORT;

const scrolledTo = (y: number, speed = 0) =>
  ({
    nativeEvent: { contentOffset: { x: 0, y }, velocity: { x: 0, y: speed } },
  }) as NativeSyntheticEvent<NativeScrollEvent>;

/** 화면 600, 내용 1000인 목록을 `offset`까지 내려 둡니다. */
async function listAt(offset: number) {
  const scrollToEnd = jest.fn();
  const scroll = { current: { scrollToEnd } as unknown as ScrollViewInstance };
  const { result } = await renderHook(() => useStickToEnd(scroll));
  const list = result.current;
  list.onLayout({ nativeEvent: { layout: { height: VIEWPORT } } });
  list.onContentSizeChange(0, CONTENT);
  list.onScroll(scrolledTo(offset));
  return { list, scrollToEnd };
}

test('끝에 있었으면 내용이 자라도 새 끝에 붙습니다', async () => {
  const { list, scrollToEnd } = await listAt(END);
  list.onContentSizeChange(0, CONTENT + 200);
  expect(scrollToEnd).toHaveBeenCalledWith({ animated: false });
});

test('아래 배너가 자라 화면이 낮아져도 끝에 붙습니다', async () => {
  const { list, scrollToEnd } = await listAt(END);
  list.onLayout({ nativeEvent: { layout: { height: VIEWPORT - 60 } } });
  expect(scrollToEnd).toHaveBeenCalledTimes(1);
});

test('옮긴 자리를 뒤늦게 알려 줘도, 이어서 자라는 배너를 끝까지 따라갑니다', async () => {
  const { list, scrollToEnd } = await listAt(END);
  list.onContentSizeChange(0, CONTENT + 10);
  list.onContentSizeChange(0, CONTENT + 40);
  list.onScroll(scrolledTo(END + 10));
  list.onContentSizeChange(0, CONTENT + 60);
  expect(scrollToEnd).toHaveBeenCalledTimes(3);
});

test('따라간 뒤 위로 떠나면 더 붙지 않습니다', async () => {
  const { list, scrollToEnd } = await listAt(END);
  list.onContentSizeChange(0, CONTENT + 60);
  list.onScroll(scrolledTo(END - 50));
  list.onContentSizeChange(0, CONTENT + 200);
  expect(scrollToEnd).toHaveBeenCalledTimes(1);
});

test('끝에서 떨어져 있으면 그대로 둡니다', async () => {
  const { list, scrollToEnd } = await listAt(100);
  list.onContentSizeChange(0, CONTENT + 200);
  expect(scrollToEnd).not.toHaveBeenCalled();
});

test('내용이 줄면 그대로 둡니다', async () => {
  const { list, scrollToEnd } = await listAt(END);
  list.onContentSizeChange(0, CONTENT - 100);
  expect(scrollToEnd).not.toHaveBeenCalled();
});

describe('끄는 중에 자라면', () => {
  async function grownWhileDragging() {
    const opened = await listAt(END);
    opened.list.onScrollBeginDrag();
    opened.list.onContentSizeChange(0, CONTENT + 200);
    expect(opened.scrollToEnd).not.toHaveBeenCalled();
    return opened;
  }

  test('끊지 않고, 손을 뗀 뒤 새 끝에 붙습니다', async () => {
    const { list, scrollToEnd } = await grownWhileDragging();
    list.onScrollEndDrag(scrolledTo(END));
    expect(scrollToEnd).toHaveBeenCalledTimes(1);
  });

  test('튕겨 나가면 멈춘 뒤에 붙습니다', async () => {
    const { list, scrollToEnd } = await grownWhileDragging();
    list.onScrollEndDrag(scrolledTo(END, 2));
    expect(scrollToEnd).not.toHaveBeenCalled();
    list.onMomentumScrollEnd();
    expect(scrollToEnd).toHaveBeenCalledTimes(1);
  });

  test('위로 떠났으면 붙지 않습니다', async () => {
    const { list, scrollToEnd } = await grownWhileDragging();
    list.onScroll(scrolledTo(END - 50));
    list.onScrollEndDrag(scrolledTo(END - 50));
    expect(scrollToEnd).not.toHaveBeenCalled();
  });
});
