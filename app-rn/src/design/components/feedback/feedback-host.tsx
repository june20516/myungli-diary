import { createContext, type ReactNode, use, useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import {
  type DialogContent,
  DialogOverlay,
  type NoticeContent,
  type QuestionContent,
} from './dialog';
import { FloatingToast, ShowToastContext, type ToastRequest } from './toast';

export interface Dialogs {
  /** 확인 창을 열고, 확정이면 true, 취소나 바깥 누르기나 뒤로 가기면 false를 돌려줍니다. */
  ask(content: QuestionContent): Promise<boolean>;
  /** 안내를 열고, 닫히면 끝납니다. 확인, 바깥 누르기, 뒤로 가기가 모두 같습니다. */
  notify(content: Omit<NoticeContent, 'variant'>): Promise<void>;
  /** 열린 창을 모두 취소로 닫습니다. 창을 연 화면이 사라질 때 씁니다. */
  cancelAll(): void;
}

const DialogsContext = createContext<Dialogs | null>(null);

export function useDialogs(): Dialogs {
  const dialogs = use(DialogsContext);
  if (!dialogs) throw new Error('FeedbackHost 안에서만 확인 창을 열 수 있습니다.');
  return dialogs;
}

/** 떠 있는 것 하나. 닫히기 시작하면 `present`가 false가 되고, 다 사라지면 목록에서 빠집니다. */
type Floating<T> = T & { readonly id: number; readonly present: boolean };

interface OpenDialog {
  readonly content: DialogContent;
  readonly answer: (isConfirmed: boolean) => void;
}

/** 확인 창과 토스트를 모든 화면과 시트 위에 그립니다. 앱에 하나, 화면 전환 틀의 바깥에 둡니다. */
export function FeedbackHost({ children }: { children: ReactNode }) {
  const dialogs = useFloating<OpenDialog>();
  const toasts = useFloating<{ request: ToastRequest }>();
  const { add: addDialog, closeAll: closeDialogs } = dialogs;
  const { add: addToast, closeAll: closeToasts } = toasts;

  const { takeFocus, returnFocus, forgetFocus } = useInputFocus();
  /** 아직 답하지 않은 창의 답. */
  const waiting = useRef(new Set<(isConfirmed: boolean) => void>());

  const open = useCallback(
    (content: DialogContent) =>
      new Promise<boolean>((resolve) => {
        const answer = (isConfirmed: boolean) => {
          waiting.current.delete(answer);
          resolve(isConfirmed);
        };
        waiting.current.add(answer);
        takeFocus();
        addDialog({ content, answer });
      }),
    [addDialog, takeFocus],
  );
  const dialogApi = useMemo<Dialogs>(
    () => ({
      ask: open,
      async notify(content) {
        await open({ ...content, variant: 'notice' });
      },
      cancelAll() {
        for (const answer of waiting.current) answer(false);
        forgetFocus();
        closeDialogs();
      },
    }),
    [open, closeDialogs, forgetFocus],
  );
  const showToast = useCallback(
    (request: ToastRequest) => {
      closeToasts();
      addToast({ request });
    },
    [closeToasts, addToast],
  );

  const isCovered = dialogs.items.some((dialog) => dialog.present);
  return (
    <DialogsContext value={dialogApi}>
      <ShowToastContext value={showToast}>
        <View style={styles.fill}>
          {/*
            iOS는 확인 창의 `accessibilityViewIsModal`이 같은 일을 합니다. `collapsable`을 끄지 않으면 Android가 이
            속성이 바뀔 때마다 안쪽 화면을 떼었다 붙여, 입력 칸의 초점이 풀립니다.
          */}
          <View
            collapsable={false}
            importantForAccessibility={isCovered ? 'no-hide-descendants' : 'auto'}
            style={styles.fill}
          >
            {children}
          </View>
          {dialogs.items.map(({ id, present, content, answer }) => (
            <DialogOverlay
              key={id}
              content={content}
              present={present}
              onAnswer={(isConfirmed) => {
                dialogs.close(id);
                const isLast = !dialogs.items.some((other) => other.present && other.id !== id);
                if (isLast) returnFocus();
                answer(isConfirmed);
              }}
              onGone={() => {
                dialogs.remove(id);
              }}
            />
          ))}
          {toasts.items.map(({ id, present, request }) => (
            <FloatingToast
              key={id}
              request={request}
              present={present}
              onExpire={() => {
                toasts.close(id);
              }}
              onGone={() => {
                toasts.remove(id);
              }}
            />
          ))}
        </View>
      </ShowToastContext>
    </DialogsContext>
  );
}

/**
 * 확인 창이 열린 동안 입력 칸의 초점을 맡아 둡니다. 초점을 가져가면 키보드가 내려가 버튼을 가리지 않고, 닫히면 쓰던
 * 칸으로 돌려줍니다.
 */
function useInputFocus() {
  const input = useRef<ReturnType<typeof TextInput.State.currentlyFocusedInput>>(null);
  const takeFocus = useCallback(() => {
    const focused = TextInput.State.currentlyFocusedInput();
    if (!focused) return;
    input.current = focused;
    focused.blur();
  }, []);
  const returnFocus = useCallback(() => {
    input.current?.focus();
    input.current = null;
  }, []);
  /** 쓰던 칸이 화면과 함께 사라질 때. 돌려주면 키보드가 다시 올라옵니다. */
  const forgetFocus = useCallback(() => {
    input.current = null;
  }, []);
  return { takeFocus, returnFocus, forgetFocus };
}

function useFloating<T extends object>() {
  const [items, setItems] = useState<readonly Floating<T>[]>([]);
  const lastId = useRef(0);
  const add = useCallback((item: T) => {
    lastId.current += 1;
    const id = lastId.current;
    setItems((current) => [...current, { ...item, id, present: true }]);
  }, []);
  const close = useCallback((id: number) => {
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, present: false } : item)),
    );
  }, []);
  const closeAll = useCallback(() => {
    setItems((current) => current.map((item) => ({ ...item, present: false })));
  }, []);
  const remove = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);
  return { items, add, close, closeAll, remove };
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
