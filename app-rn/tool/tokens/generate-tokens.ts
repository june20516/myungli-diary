import {
  isObject,
  parseColor,
  parseDimension,
  parseDurationMs,
  TokenError,
  type ResolvedTheme,
  type ResolvedToken,
} from './dtcg';
import type { TokenThemes } from './themes';

export const TOKENS_HEADER = '// 생성 코드: npm run gen:tokens. 손으로 고치지 않습니다.';

/** 생성 코드에 내지 않는 원시 팔레트. 화면은 의미 역할만 씁니다. */
const RAW_PALETTE = /^color\.(sage|coral|gold|neutral)\.|^color\.white$/;

/** 테마에서 TypeScript 토큰 소스를 만듭니다. */
export function generateTokensSource({ lightKo, darkKo, lightJa }: TokenThemes): string {
  const colors = namesOf(lightKo, ({ type, name }) => type === 'color' && !RAW_PALETTE.test(name));
  const types = namesOf(lightKo, ({ type }) => type === 'typography');
  const gradients = namesOf(lightKo, ({ type }) => type === 'gradient');
  const families = namesOf(lightKo, ({ type }) => type === 'fontFamily');
  const under = (prefix: string) => namesOf(lightKo, ({ name }) => name.startsWith(prefix));

  const colorIds = identifiers(colors, (name) => camel(name, 1));
  const typeIds = identifiers(types, (name) => camel(name, 1));
  const gradientIds = identifiers(gradients, (name) => camel(name, 1));
  const familyIds = identifiers(families, (name) => camel(name, 2));

  return [
    TOKENS_HEADER,
    "import type { FontFamilyList, GradientToken, TypeStyle } from '../token-types';",

    themedInterface('ColorTokens', '의미 역할 색.', 'string', lightKo, colorIds),
    constant('lightColors', valuesOf(lightKo, colorIds, colorValue), 'ColorTokens'),
    constant('darkColors', valuesOf(darkKo, colorIds, colorValue), 'ColorTokens'),

    themedInterface(
      'TypeTokens',
      '글자 스타일. 영어는 한국어 값을 씁니다.',
      'TypeStyle',
      lightKo,
      typeIds,
    ),
    constant('koType', valuesOf(lightKo, typeIds, typeStyleValue), 'TypeTokens'),
    constant('jaType', valuesOf(lightJa, typeIds, typeStyleValue), 'TypeTokens'),

    themedInterface(
      'FontFamilyTokens',
      '글꼴 묶음. 앞 글꼴에 없는 글자를 다음 글꼴로 그립니다.',
      'FontFamilyList',
      lightKo,
      familyIds,
    ),
    constant(
      'koFontFamilies',
      valuesOf(lightKo, familyIds, ({ value }) => value),
      'FontFamilyTokens',
    ),
    constant(
      'jaFontFamilies',
      valuesOf(lightJa, familyIds, ({ value }) => value),
      'FontFamilyTokens',
    ),

    themedInterface(
      'GradientTokens',
      '그라데이션. `cssGradient`로 그립니다.',
      'GradientToken',
      lightKo,
      gradientIds,
    ),
    constant('lightGradients', valuesOf(lightKo, gradientIds, gradientValue), 'GradientTokens'),
    constant('darkGradients', valuesOf(darkKo, gradientIds, gradientValue), 'GradientTokens'),

    '/** 간격(dp). */',
    constant('space', valuesOf(lightKo, identifiers(under('space.'), stepId), dimensionValue)),
    '/** 모서리 반경(dp). */',
    constant(
      'radii',
      valuesOf(
        lightKo,
        identifiers(under('radius.'), (name) => camel(name, 1)),
        dimensionValue,
      ),
    ),
    '/** 선 굵기(dp). */',
    constant(
      'borders',
      valuesOf(
        lightKo,
        identifiers(under('border.width.'), (name) => camel(name, 2)),
        dimensionValue,
      ),
    ),
    '/** 아이콘 크기 단계(dp). */',
    constant(
      'iconSizes',
      valuesOf(lightKo, identifiers(under('size.icon.'), stepId), dimensionValue),
    ),
    '/** 움직임 시간(ms), 곡선(`Easing.bezier`의 인자), 이동 거리(dp). */',
    constant('motion', valuesOf(lightKo, motionIdentifiers(under('motion.')), motionValue)),
    '/** 그림자(`boxShadow`). */',
    constant(
      'shadows',
      valuesOf(
        lightKo,
        identifiers(under('shadow.'), (name) => camel(name, 1)),
        shadowValue,
      ),
    ),
  ].join('\n');
}

// ---- 이름 ----

/** 토큰 이름 → 생성 코드의 이름 */
type Identifiers = ReadonlyMap<string, string>;

const namesOf = (theme: ResolvedTheme, include: (token: ResolvedToken) => boolean): string[] =>
  [...theme.values()].filter(include).map((token) => token.name);

/** 앞 묶음 이름 `skip`개를 떼고 camelCase로 씁니다. `color.bg.base` → `bgBase` */
function camel(name: string, skip: number): string {
  const [first = '', ...rest] = name.split('.').slice(skip).join('-').split('-');
  return first + rest.map(capitalize).join('');
}

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/** 숫자로 된 단계 이름. `space.16` → `s16` */
const stepId = (name: string) => `s${name.split('.').at(-1) ?? ''}`;

/** 서로 다른 토큰이 같은 이름이 되면 실패합니다. */
function identifiers(names: readonly string[], toId: (name: string) => string): Identifiers {
  const nameById = new Map<string, string>();
  for (const name of names) {
    const id = toId(name);
    const previous = nameById.get(id);
    if (previous !== undefined) {
      throw new TokenError(`'${previous}'와 '${name}'이 같은 이름 '${id}'가 됩니다.`);
    }
    nameById.set(id, name);
  }
  return new Map([...nameById].map(([id, name]) => [name, id]));
}

/** 시간, 곡선, 거리에 같은 이름(예: `page`)이 있으면 종류를 뒤에 붙입니다(`pageDuration`). */
function motionIdentifiers(names: readonly string[]): Identifiers {
  const baseOf = (name: string) => camel(name, 2);
  const isShared = (name: string) =>
    names.filter((other) => baseOf(other) === baseOf(name)).length > 1;
  return identifiers(names, (name) =>
    isShared(name) ? baseOf(name) + capitalize(name.split('.')[1] ?? '') : baseOf(name),
  );
}

// ---- 소스 ----

function themedInterface(
  interfaceName: string,
  description: string,
  valueType: string,
  theme: ResolvedTheme,
  ids: Identifiers,
): string {
  const fields = [...ids].map(
    ([name, id]) => `${docComment(theme.get(name)?.description)}readonly ${id}: ${valueType};`,
  );
  return [`/** ${description} */`, `export interface ${interfaceName} {`, ...fields, '}'].join(
    '\n',
  );
}

function docComment(description: string | undefined): string {
  if (description === undefined) return '';
  const lines = description.split('\n');
  if (lines.length === 1) return `/** ${description} */\n`;
  return `/**\n${lines.map((line) => ` * ${line}\n`).join('')} */\n`;
}

function constant(name: string, value: Record<string, unknown>, type?: string): string {
  const source = JSON.stringify(value);
  return type === undefined
    ? `export const ${name} = ${source} as const;`
    : `export const ${name}: ${type} = ${source};`;
}

function valuesOf(
  theme: ResolvedTheme,
  ids: Identifiers,
  toValue: (token: ResolvedToken) => unknown,
): Record<string, unknown> {
  return Object.fromEntries(
    [...ids].map(([name, id]) => {
      const token = theme.get(name);
      if (!token) throw new TokenError(`토큰 '${name}'이 없습니다.`);
      return [id, toValue(token)];
    }),
  );
}

// ---- 값 ----

const dimensionValue = ({ value }: ResolvedToken) => parseDimension(value);

const colorValue = ({ value }: ResolvedToken) => cssColor(value);

function cssColor(value: unknown): string {
  const { hex, alpha } = parseColor(value);
  if (alpha === 1) return hex;
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  return `rgba(${[...channels, alpha].join(', ')})`;
}

function typeStyleValue({ name, value, extensions }: ResolvedToken): Record<string, unknown> {
  if (!isObject(value)) throw new TokenError(`'${name}'의 값이 객체가 아닙니다.`);
  const { fontFamily, fontWeight, lineHeight } = value;
  if (!Array.isArray(fontFamily)) throw new TokenError(`'${name}'의 fontFamily가 목록이 아닙니다.`);
  if (
    typeof fontWeight !== 'number' ||
    fontWeight < 100 ||
    fontWeight > 900 ||
    fontWeight % 100 !== 0
  ) {
    throw new TokenError(`'${name}'의 fontWeight ${String(fontWeight)}는 쓸 수 없습니다.`);
  }
  if (typeof lineHeight !== 'number')
    throw new TokenError(`'${name}'의 lineHeight가 숫자가 아닙니다.`);

  const fontSize = parseDimension(value.fontSize);
  return {
    fontFamily: fontFamily[0] as string,
    fontSize,
    fontWeight: String(fontWeight),
    letterSpacing: parseDimension(value.letterSpacing),
    // 토큰은 글자 크기에 곱하는 배수이고 RN은 dp입니다. 곱셈의 소수 오차만 없앱니다.
    lineHeight: Number((fontSize * lineHeight).toFixed(4)),
    ...(Array.isArray(extensions.fontFeatures) && {
      fontVariant: extensions.fontFeatures.map(fontVariantOf),
    }),
  };
}

function fontVariantOf(feature: unknown): string {
  if (feature === 'tnum') return 'tabular-nums';
  throw new TokenError(`알 수 없는 fontFeature '${String(feature)}'입니다.`);
}

function gradientValue({ name, value, extensions }: ResolvedToken): Record<string, unknown> {
  const { angle } = extensions;
  if (typeof angle !== 'number') throw new TokenError(`'${name}'에 angle 확장이 없습니다.`);
  if (!Array.isArray(value)) throw new TokenError(`'${name}'의 값이 목록이 아닙니다.`);
  const stops = value.map((stop: unknown) => {
    if (!isObject(stop) || typeof stop.position !== 'number') {
      throw new TokenError(`'${name}'의 멈춤에 position이 없습니다.`);
    }
    return { color: cssColor(stop.color), position: stop.position };
  });
  return { angle, stops };
}

function motionValue({ name, type, value }: ResolvedToken): unknown {
  switch (type) {
    case 'duration':
      return parseDurationMs(value);
    case 'dimension':
      return parseDimension(value);
    case 'cubicBezier':
      if (Array.isArray(value) && value.length === 4) return value;
      throw new TokenError(`'${name}'의 cubicBezier는 숫자 4개여야 합니다.`);
    default:
      throw new TokenError(`'${name}'의 $type '${type}'은 움직임에 없습니다.`);
  }
}

function shadowValue({ name, value }: ResolvedToken): unknown[] {
  const layers: unknown[] = Array.isArray(value) ? value : [value];
  return layers.map((layer) => {
    if (!isObject(layer)) throw new TokenError(`'${name}'의 그림자가 객체가 아닙니다.`);
    return {
      offsetX: parseDimension(layer.offsetX),
      offsetY: parseDimension(layer.offsetY),
      blurRadius: parseDimension(layer.blur),
      spreadDistance: parseDimension(layer.spread),
      color: cssColor(layer.color),
    };
  });
}
