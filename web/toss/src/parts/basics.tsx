import { useEffect, useRef, type ReactNode } from "react";

export const SUPPORT_MAIL = "support@myungli-diary.app";

export function SupportMail() {
  return <a className="mail" href={`mailto:${SUPPORT_MAIL}`}>{SUPPORT_MAIL}</a>;
}

export function Banner({ children, className = "" }: { readonly children: ReactNode; readonly className?: string }) {
  return <div className={`banner ${className}`} role="status">{children}</div>;
}

/** 화면을 보여 줄 수 없을 때: 까닭과 할 일 하나 */
export function Problem({ text, action, onAction }: { readonly text: string; readonly action: string; readonly onAction: () => void }) {
  return (
    <>
      <main className="page"><p className="read" role="status">{text}</p></main>
      <div className="dock"><button type="button" className="btn fill" onClick={onAction}>{action}</button></div>
    </>
  );
}

/** 창과 시트. 초점이 밖으로 나가지 않는 것은 브라우저의 dialog가 맡습니다. */
export function Modal({ label, sheet = false, role, onClose, children }: {
  readonly label: string;
  /** 아래에서 올라오는 시트. 바깥을 눌러도 닫힙니다. */
  readonly sheet?: boolean;
  readonly role?: "alertdialog";
  readonly onClose: () => void;
  readonly children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => { dialog?.close(); };
  }, []);
  return (
    <dialog ref={ref} className="modal" role={role} aria-label={label} onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <div className={sheet ? "scrim" : "scrim center"} onClick={(event) => { if (sheet && event.target === event.currentTarget) onClose(); }}>
        <div className={sheet ? "sheet" : "dialog"}>{children}</div>
      </div>
    </dialog>
  );
}
