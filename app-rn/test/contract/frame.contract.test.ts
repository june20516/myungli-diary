import { readContract } from '../support/contract-files';

import { adBanner } from '@/design/components/frame/ad-banner';
import { appBar } from '@/design/components/frame/app-bar';
import { frameSurface } from '@/design/components/frame/frame-surface';
import { sectionHeader } from '@/design/components/frame/section-header';
import { sheetFrame } from '@/design/components/frame/sheet';
import { SHEET_HEADING_TOP_GAP } from '@/design/components/frame/sheet-heading';
import { tabBar, tabIcons } from '@/design/components/frame/tab-bar';
import { sealSizes } from '@/design/elements/seal';
import { iconSizes, space } from '@/design/tokens/gen/tokens';

type Parts = Record<string, Record<string, unknown>>;

const { components } = JSON.parse(readContract('docs/identity/design/components/frame.json')) as {
  components: { id: string; parts: Parts }[];
};
function partsOf(id: string): Parts {
  const spec = components.find((component) => component.id === id);
  if (!spec) throw new Error(`${id} 명세가 없습니다`);
  return spec.parts;
}

const px = (value: number) => ({ value, unit: 'px' });
/** `{space.12}`처럼 적은 토큰의 값. */
const spaceOf = (token: unknown) =>
  space[String(token).replace(/^\{space\.(\d+)\}$/, 's$1') as keyof typeof space];
const iconSizeOf = (token: unknown) =>
  iconSizes[String(token).replace(/^\{size\.icon\.(\d+)\}$/, 's$1') as keyof typeof iconSizes];

test('section-header의 치수', () => {
  const { title, description, contentGap, sectionGap } = partsOf('section-header');
  expect(title).toMatchObject({ type: '{type.label.lg}', fontWeight: 600 });
  expect(description).toMatchObject({ type: '{type.caption.md}' });
  expect(sectionHeader.descriptionGap).toBe(spaceOf(description?.marginTop));
  expect(sectionHeader.contentGap).toBe(spaceOf(contentGap));
  expect(sectionHeader.sectionGap).toBe(spaceOf(sectionGap));
});

test('app-bar의 치수', () => {
  const { container, action, textAction } = partsOf('app-bar');
  expect(container).toMatchObject({ bg: 'transparent', height: px(appBar.height) });
  expect(appBar.paddingX).toBe(spaceOf(container?.paddingX));
  expect(action).toMatchObject({ target: px(appBar.action.target), max: 2 });
  expect(appBar.action.iconSize).toBe(iconSizeOf((action?.icon as { size: string }).size));
  const { minTarget, maxWidth, paddingX, dots } = appBar.textAction;
  expect(textAction).toMatchObject({
    type: '{type.label.lg}',
    minTarget,
    maxWidth: px(maxWidth),
    maxLines: 1,
    dots: { count: 3, size: px(dots.size), color: 'label-color' },
  });
  expect(paddingX).toBe(spaceOf(textAction?.paddingX));
  expect(dots.gap).toBe(spaceOf((textAction?.dots as { gap: string }).gap));
});

test('tab-bar의 치수와 아이콘', () => {
  const { container, tab, icon, icons, label, seal } = partsOf('tab-bar');
  expect(container).toMatchObject({
    bg: '{color.bar.bg}',
    backdropBlur: px(frameSurface.backdropBlur),
    height: px(tabBar.height),
    topBorder: { color: '{color.line}', width: px(frameSurface.topLine) },
  });
  expect(tab).toEqual({ count: Object.keys(tabIcons).length, minTarget: tabBar.minTarget });
  expect(tabBar.iconSize).toBe(iconSizeOf(icon?.size));
  expect(label?.type).toBe('{type.caption.sm}');
  expect(seal).toMatchObject({ variant: 'fill', size: px(sealSizes[tabBar.seal]) });
  const camelCase = (name: unknown) =>
    String(name).replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase());
  expect(Object.entries(tabIcons)).toEqual(
    Object.entries(icons ?? {}).map(([name, glyph]) => [name, camelCase(glyph)]),
  );
});

test('ad-banner의 치수', () => {
  const { container } = partsOf('ad-banner');
  expect(container).toMatchObject({
    bg: '{color.bar.bg}',
    backdropBlur: px(frameSurface.backdropBlur),
    topBorder: { color: '{color.line}', width: px(frameSurface.topLine) },
  });
  expect(adBanner.paddingY).toBe(spaceOf(container?.paddingY));
});

test('sheet의 치수와 닫는 기준', () => {
  const spec = components.find(({ id }) => id === 'sheet') as unknown as {
    variants: { id: string; parts: Parts }[];
    a11y: object;
  };
  const maxHeights = spec.variants.map(({ id, parts }) => [id, parts.container?.maxHeight]);
  expect(Object.fromEntries(maxHeights)).toEqual({
    half: `${String(sheetFrame.halfFraction * 100)}%`,
    full: `100% - top-safe-area - ${String(sheetFrame.fullTopGap)}px`,
  });
  const { container, handleArea, handle, title, dragDismiss } = partsOf('sheet');
  expect(container).toMatchObject({ bg: '{color.bg.sheet}', radiusTop: '{radius.xl}' });
  expect(sheetFrame.paddingX).toBe(spaceOf(container?.paddingX));
  expect(sheetFrame.paddingBottom).toBe(spaceOf(container?.paddingBottom));
  expect(handleArea).toMatchObject({
    height: px(sheetFrame.handleArea.height),
    minTarget: sheetFrame.handleArea.touchHeight,
    drag: true,
  });
  expect(handle).toMatchObject({
    width: px(sheetFrame.handle.width),
    height: px(sheetFrame.handle.height),
    radius: '{radius.full}',
    color: '{color.line}',
  });
  expect(SHEET_HEADING_TOP_GAP).toBe(spaceOf(title?.marginTop));
  expect(dragDismiss).toMatchObject({ threshold: sheetFrame.dismiss.fraction, fling: true });
  expect(spec.a11y).toMatchObject({ role: 'dialog', modal: true, focusOnOpen: 'first-heading' });
});
