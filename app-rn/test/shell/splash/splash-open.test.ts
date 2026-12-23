import { splashBookAt, splashOpen, splashSideAt } from '@/shell/splash/splash-open';

describe('책이 열리는 단계(V151)', () => {
  test('네이티브 스플래시와 같은 닫힌 책에서 시작합니다', () => {
    expect(splashBookAt(0)).toEqual({
      scale: 1,
      slideX: 0,
      shadeOpacity: 0,
      leftShadowOpacity: 0,
      angles: { cover: 0, firstLeaf: 0, secondLeaf: 0 },
    });
  });

  test('420ms에 1.5배까지 커지고 그 뒤 표지가 넘어가기 시작합니다', () => {
    const growing = splashBookAt(210).scale;
    expect(growing).toBeGreaterThan(1);
    expect(growing).toBeLessThan(1.5);
    expect(splashBookAt(420)).toMatchObject({ scale: 1.5, angles: { cover: 0 } });
    expect(splashBookAt(440).angles.cover).toBeGreaterThan(0);
  });

  test('속지는 표지가 넘어가기 시작한 뒤 260ms, 380ms에 따라 넘어갑니다', () => {
    expect(splashBookAt(680).angles.firstLeaf).toBe(0);
    expect(splashBookAt(700).angles.firstLeaf).toBeGreaterThan(0);
    expect(splashBookAt(800).angles.secondLeaf).toBe(0);
    expect(splashBookAt(820).angles.secondLeaf).toBeGreaterThan(0);
    expect(splashBookAt(1120).angles).toMatchObject({ cover: 180, firstLeaf: 180 });
  });

  test('1220ms에 다 펼쳐진 책이 가운데에 놓입니다', () => {
    const opened = splashBookAt(splashOpen.duration);
    expect(opened).toMatchObject({
      scale: 1.5,
      slideX: splashOpen.slideX,
      leftShadowOpacity: 1,
      angles: { cover: 180, firstLeaf: 180, secondLeaf: 180 },
    });
    expect(opened.shadeOpacity).toBeCloseTo(0);
  });

  test('왼쪽 그림자는 표지가 150°를 넘어야 나타나고, 그늘은 0.22를 넘지 않습니다', () => {
    const { angles, leftShadowOpacity, shadeOpacity } = splashBookAt(770);
    expect(angles.cover).toBeLessThan(150);
    expect(leftShadowOpacity).toBe(0);
    expect(shadeOpacity).toBeGreaterThan(0);
    expect(shadeOpacity).toBeLessThanOrEqual(0.22);
  });
});

describe('넘어가는 면', () => {
  test('90°까지 앞면이, 넘으면 뒷면이 보입니다', () => {
    const visibleAt = (angle: number) =>
      (['front', 'back'] as const).filter((side) => splashSideAt(angle, side).isVisible);
    expect(visibleAt(0)).toEqual(['front']);
    expect(visibleAt(90)).toEqual(['front']);
    expect(visibleAt(90.1)).toEqual(['back']);
    expect(visibleAt(180)).toEqual(['back']);
  });

  test('다 넘어간 뒷면은 돌리지 않은 그림이고, 서 있을 때 가장 어둡습니다', () => {
    expect(splashSideAt(180, 'back').rotateY).toBe(0);
    expect(splashSideAt(90, 'front')).toMatchObject({ rotateY: -90, darken: 0.12 });
  });
});
