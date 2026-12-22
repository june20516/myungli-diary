import { createContext, type ReactNode, use, useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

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
  const { add: addDialog } = dialogs;
  const { add: addToast, closeAll: closeToasts } = toasts;

  const open = useCallback(
    (content: DialogContent) =>
      new Promise<boolean>((answer) => {
        addDialog({ content, answer });
      }),
    [addDialog],
  );
  const dialogApi = useMemo<Dialogs>(
    () => ({
      ask: open,
      async notify(content) {
        await open({ ...content, variant: 'notice' });
      },
    }),
    [open],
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
          {/* iOS는 확인 창의 `accessibilityViewIsModal`이 같은 일을 합니다. */}
          <View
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
