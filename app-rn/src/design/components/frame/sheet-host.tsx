import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { BackHandler, Keyboard, StyleSheet, View } from 'react-native';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { SurfaceActiveContext, useSurfaceActive } from '../../interaction/surface-active';
import { ToastScope } from '../feedback/toast-anchor';

import { createSheetLayer, Sheet, type SheetLayer, type SheetSize } from './sheet';

export interface SheetRequest<Result> {
  size: SheetSize;
  /** 스크린리더가 읽는 시트 이름. 제목이 아직 없는 동안에도 알려집니다. */
  label: string;
  /** 시트 뿌리의 화면 이름(IA id). */
  screenId?: string;
  /** 시트 내용. `close`에 준 값이 `open`의 결과가 됩니다. */
  content: (close: (result?: Result) => void) => ReactNode;
}

export interface Sheets {
  /** 시트를 열고, 닫히기 시작하면 결과를 줍니다. 고르지 않고 닫으면 `undefined`입니다. */
  open<Result = void>(request: SheetRequest<Result>): Promise<Result | undefined>;
}

const SheetsContext = createContext<Sheets | null>(null);

export function useSheets(): Sheets {
  const sheets = use(SheetsContext);
  if (!sheets) throw new Error('SheetHost 안에서만 시트를 열 수 있습니다.');
  return sheets;
}

interface OpenSheet {
  readonly id: number;
  /** 닫히기 시작하면 false. 다 내려가면 목록에서 빠집니다. */
  readonly present: boolean;
  readonly size: SheetSize;
  readonly label: string;
  readonly screenId: string | undefined;
  readonly layer: SheetLayer;
  readonly content: ReactNode;
  readonly close: () => void;
}

/**
 * `children`(탭 화면 전체나 화면 하나) 위에 시트를 쌓습니다. 시트 안에서 연 시트도 여기에 쌓이고, 뒤로 가기와 바깥
 * 누르기와 끌어 내리기는 맨 위 하나만 닫습니다(V100). 이 위에 다른 화면이 열리면 시트는 그 아래에 남습니다.
 */
export function SheetHost({ children }: { children: ReactNode }) {
  const isActive = useSurfaceActive();
  const [sheets, setSheets] = useState<readonly OpenSheet[]>([]);
  const lastId = useRef(0);

  const open = useCallback(
    <Result,>({ size, label, screenId, content }: SheetRequest<Result>) =>
      new Promise<Result | undefined>((resolve) => {
        Keyboard.dismiss();
        lastId.current += 1;
        const id = lastId.current;
        const close = (result?: Result) => {
          setSheets((current) => startClosing(current, id));
          resolve(result);
        };
        const sheet: OpenSheet = {
          id,
          present: true,
          size,
          label,
          screenId,
          layer: createSheetLayer(),
          content: content(close),
          close: () => {
            close();
          },
        };
        setSheets((current) => [...current, sheet]);
      }),
    [],
  );
  const api = useMemo<Sheets>(() => ({ open }), [open]);

  const closeTop = sheets.findLast(({ present }) => present)?.close;
  useEffect(() => {
    if (!closeTop || !isActive) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      closeTop();
      return true;
    });
    return () => {
      back.remove();
    };
  }, [closeTop, isActive]);

  // 닫히는 중에도 다 사라질 때까지는 덮인 것으로 봅니다.
  const isCovered = sheets.length > 0;
  return (
    <SheetsContext value={api}>
      <View style={styles.fill}>
        {/* `collapsable`을 끄지 않으면 Android가 이 속성이 바뀔 때마다 안쪽 화면을 떼었다 붙입니다. */}
        <View collapsable={false} {...(isCovered && hiddenFromReader)} style={styles.fill}>
          <SurfaceActiveContext value={isActive && !isCovered}>{children}</SurfaceActiveContext>
        </View>
        {sheets.map(({ id, content, ...sheet }, index) => {
          const above = sheets[index + 1];
          return (
            <SurfaceActiveContext key={id} value={isActive && !above}>
              <ToastScope>
                <Sheet
                  {...sheet}
                  above={above?.layer}
                  isBottom={index === 0}
                  onGone={() => {
                    setSheets((current) => current.filter((other) => other.id !== id));
                  }}
                >
                  {content}
                </Sheet>
              </ToastScope>
            </SurfaceActiveContext>
          );
        })}
      </View>
    </SheetsContext>
  );
}

/** 맨 위 시트는 내려가며 닫히고, 위에 다른 시트가 덮은 시트는 보이지 않으므로 바로 뺍니다. */
function startClosing(sheets: readonly OpenSheet[], id: number): readonly OpenSheet[] {
  const open = sheets.filter(({ present }) => present);
  if (!open.some((sheet) => sheet.id === id)) return sheets;
  if (open.at(-1)?.id !== id) return sheets.filter((sheet) => sheet.id !== id);
  return sheets.map((sheet) => (sheet.id === id ? { ...sheet, present: false } : sheet));
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
