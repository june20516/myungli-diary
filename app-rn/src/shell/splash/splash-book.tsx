import { useState } from 'react';
import { Image, type ImageSourcePropType, StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import bookBase from '../../../assets/brand/myungli/splash-open/book-base.webp';
import coverFront from '../../../assets/brand/myungli/splash-open/cover-front.webp';
import coverInside from '../../../assets/brand/myungli/splash-open/cover-inside.webp';
import leafBack from '../../../assets/brand/myungli/splash-open/leaf-back.webp';
import leafFront from '../../../assets/brand/myungli/splash-open/leaf-front.webp';
import leftShadow from '../../../assets/brand/myungli/splash-open/shadow-left.webp';

import {
  type SplashBookFrame,
  type SplashFlip,
  splashOpen,
  type SplashSide,
  splashSideAt,
} from './splash-open';

/**
 * 넘어가는 면을 아래부터 그리는 순서. 오른쪽에 놓인 앞면은 표지가 맨 위이고, 넘어간 뒷면은 나중에 넘어간 것이 위입니다.
 * 한 면의 앞뒤가 함께 보이지 않아 순서를 바꿀 일이 없습니다.
 */
const sides: readonly { flip: SplashFlip; side: SplashSide; image: ImageSourcePropType }[] = [
  { flip: 'secondLeaf', side: 'front', image: leafFront },
  { flip: 'firstLeaf', side: 'front', image: leafFront },
  { flip: 'cover', side: 'front', image: coverFront },
  { flip: 'cover', side: 'back', image: coverInside },
  { flip: 'firstLeaf', side: 'back', image: leafBack },
  { flip: 'secondLeaf', side: 'back', image: leafBack },
];

/** 면마다 그림과 어둡게 하는 덮개, 그리고 왼쪽 그림자와 책 몸통. */
const IMAGE_COUNT = sides.length * 2 + 2;

/** 스플래시의 책을 288 캔버스에 그립니다. 그림을 모두 읽으면(읽지 못한 것 포함) `onReady`를 부릅니다. */
export function SplashBook({
  frame,
  onReady,
}: {
  frame: SharedValue<SplashBookFrame>;
  onReady: () => void;
}) {
  const [countLoaded] = useState(() => createCountdown(IMAGE_COUNT));
  const onLoadEnd = () => {
    if (countLoaded()) onReady();
  };
  const book = useAnimatedStyle(() => ({
    transform: [{ scale: frame.value.scale }, { translateX: frame.value.slideX }],
  }));
  const shadow = useAnimatedStyle(() => ({ opacity: frame.value.leftShadowOpacity }));
  const shade = useAnimatedStyle(() => ({ opacity: frame.value.shadeOpacity }));
  return (
    <Animated.View testID="splash-book" style={[styles.canvas, book]}>
      <Animated.View style={[styles.layer, shadow]}>
        <Layer image={leftShadow} onLoadEnd={onLoadEnd} />
      </Animated.View>
      <View style={styles.layer}>
        <Layer image={bookBase} onLoadEnd={onLoadEnd} />
      </View>
      <Animated.View style={[styles.shade, shade]} />
      {sides.map(({ flip, side, image }) => (
        <TurningSide key={`${flip}.${side}`} {...{ frame, flip, side, image, onLoadEnd }} />
      ))}
    </Animated.View>
  );
}

function TurningSide({
  frame,
  flip,
  side,
  image,
  onLoadEnd,
}: {
  frame: SharedValue<SplashBookFrame>;
  flip: SplashFlip;
  side: SplashSide;
  image: ImageSourcePropType;
  onLoadEnd: () => void;
}) {
  const visible = useAnimatedStyle(() => ({
    opacity: splashSideAt(frame.value.angles[flip], side).isVisible ? 1 : 0,
  }));
  const turned = useAnimatedStyle(() => ({
    transform: [
      { perspective: splashOpen.perspective },
      { rotateY: `${String(splashSideAt(frame.value.angles[flip], side).rotateY)}deg` },
    ],
  }));
  const darkened = useAnimatedStyle(() => ({
    opacity: splashSideAt(frame.value.angles[flip], side).darken,
  }));
  return (
    // 투명도를 바깥에 두면 돌린 면이 여기서 납작해져, iOS가 면끼리 겹친 자리를 잘라 그리지 않습니다.
    <Animated.View style={[styles.hinged, visible]}>
      <Animated.View testID={`splash-${flip}-${side}`} style={[styles.fill, turned]}>
        <View style={styles.hingedLayer}>
          <Layer image={image} onLoadEnd={onLoadEnd} />
          <Animated.View style={[styles.fill, darkened]}>
            <Layer image={image} onLoadEnd={onLoadEnd} isShadow />
          </Animated.View>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

/** 층 그림 하나. `isShadow`면 그림 모양의 검은 면입니다. */
function Layer({
  image,
  onLoadEnd,
  isShadow = false,
}: {
  image: ImageSourcePropType;
  onLoadEnd: () => void;
  isShadow?: boolean;
}) {
  return (
    <Image
      source={image}
      resizeMode="stretch"
      fadeDuration={0}
      onLoadEnd={onLoadEnd}
      style={[styles.image, isShadow && styles.blackened]}
    />
  );
}

/** `count`번째로 부를 때만 true인 함수. */
function createCountdown(count: number): () => boolean {
  let left = count;
  return () => {
    left -= 1;
    return left === 0;
  };
}

const { canvas, layer, pages, hingeX, shade } = splashOpen;

/**
 * 넘어가는 면의 자리. Android는 뷰의 가운데가 아닌 축으로 돌리면 원근이 틀어져, 축이 가운데에 오게 층보다 조금 넓게
 * 잡습니다.
 */
const hingedHalf = Math.max(hingeX - layer.left, layer.left + layer.width - hingeX);
const hingedLeft = hingeX - hingedHalf;

const styles = StyleSheet.create({
  canvas: { width: canvas, height: canvas },
  fill: StyleSheet.absoluteFill,
  layer: { position: 'absolute', ...layer },
  image: { width: layer.width, height: layer.height },
  blackened: { tintColor: 'black' },
  shade: {
    position: 'absolute',
    ...pages,
    backgroundImage: `linear-gradient(90deg, rgba(${shade.color}, 1) 0%, rgba(${shade.color}, 0) ${String(shade.extent * 100)}%)`,
  },
  hinged: {
    position: 'absolute',
    left: hingedLeft,
    top: layer.top,
    width: hingedHalf * 2,
    height: layer.height,
  },
  hingedLayer: {
    position: 'absolute',
    left: layer.left - hingedLeft,
    top: 0,
    width: layer.width,
    height: layer.height,
  },
});
