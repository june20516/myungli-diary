import {
  type ComponentRef,
  createContext,
  type ReactElement,
  type ReactNode,
  type Ref,
  use,
  useCallback,
  useRef,
  useState,
} from 'react';
import { PixelRatio, StyleSheet, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { SdkFailure } from '../platform/crash-reporter';
import { withinLimit } from '../platform/within-limit';

import { flatScale } from './flat-scale';

/** 그림 하나를 만드는 데 기다리는 시간. */
export const OFFSCREEN_TIMEOUT_MS = 10_000;

export interface OffscreenImage {
  /** 내용의 크기(dp). */
  readonly width: number;
  readonly height: number;
  /** 1dp를 몇 픽셀로 그릴지. */
  readonly pixelRatio: number;
  /** 그릴 내용. 다 그려지면 `onReady`를 불러야 하고, 부르지 않으면 시간이 다 되어 실패합니다. */
  readonly render: (onReady: () => void) => ReactElement;
}

/** 화면 밖에 그려 PNG 파일로 만들고 그 주소를 돌려줍니다. */
export type CaptureOffscreen = (image: OffscreenImage) => Promise<string>;

const CaptureContext = createContext<CaptureOffscreen | null>(null);

export function useOffscreenCapture(): CaptureOffscreen {
  const capture = use(CaptureContext);
  if (!capture) throw new Error('OffscreenHost 안에서만 그림을 만들 수 있습니다.');
  return capture;
}

type StageView = ComponentRef<typeof View>;

interface Drawing extends OffscreenImage {
  readonly onReady: () => void;
}

/**
 * 화면 밖에 그리는 자리. 부른 화면이 닫혀도 끝까지 그리도록 앱에 하나, 화면들의 바깥에 둡니다. 한 번에 하나씩
 * 그리고, 겹쳐 부르면 앞의 것이 끝난 뒤에 시작합니다.
 */
export function OffscreenHost({ children }: { children: ReactNode }) {
  const [drawing, setDrawing] = useState<Drawing | null>(null);
  const stage = useRef<StageView>(null);
  const last = useRef<Promise<unknown>>(Promise.resolve());

  const capture = useCallback<CaptureOffscreen>((image) => {
    async function draw(): Promise<string> {
      try {
        await inTime(
          new Promise<void>((resolve) => {
            setDrawing({ ...image, onReady: resolve });
          }),
        );
        return await inTime(
          captureRef(stage, {
            width: image.width * image.pixelRatio,
            height: image.height * image.pixelRatio,
            sizeUnit: 'px',
            format: 'png',
            result: 'tmpfile',
            // iOS의 다른 방법은 화면에 보이는 것을 찍는 것이라, 화면 밖의 뷰에는 이것을 씁니다.
            useRenderInContext: true,
          }),
        );
      } finally {
        setDrawing(null);
      }
    }
    const drawn = last.current.then(draw);
    last.current = drawn.catch(() => undefined);
    return drawn;
  }, []);

  return (
    <CaptureContext value={capture}>
      {children}
      {drawing && <Stage ref={stage} drawing={drawing} />}
    </CaptureContext>
  );
}

/** 내보내는 픽셀 수 그대로 놓은 내용. Android는 놓인 크기로 그린 뒤 늘리므로, 작게 놓으면 흐려집니다. */
function Stage({
  drawing: { width, height, pixelRatio, render, onReady },
  ref,
}: {
  drawing: Drawing;
  ref: Ref<StageView>;
}) {
  const scale = pixelRatio / PixelRatio.get();
  return (
    <View
      ref={ref}
      testID="offscreen-stage"
      collapsable={false}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.stage, { width: width * scale, height: height * scale }]}
    >
      <View style={[styles.content, { width, height, transform: flatScale(scale) }]}>
        {render(onReady)}
      </View>
    </View>
  );
}

const inTime = <T,>(work: Promise<T>): Promise<T> =>
  withinLimit(work, OFFSCREEN_TIMEOUT_MS, new SdkFailure('offscreen.timeout'));

const styles = StyleSheet.create({
  stage: { position: 'absolute', left: -10_000, top: 0, overflow: 'hidden' },
  content: { transformOrigin: 'top left' },
});
