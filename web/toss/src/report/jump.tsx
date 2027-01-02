import type { ReactNode } from "react";

interface JumpLinkProps {
  readonly to: string;
  readonly isCurrent?: boolean;
  readonly className?: string;
  /** 글자만으로 어디로 가는지 모를 때 낭독기가 읽을 이름 */
  readonly label?: string;
  readonly children: ReactNode;
}

/** 초점은 받을 수 있는 자리(tabIndex)에만 옮겨 갑니다. */
function jumpTo(id: string) {
  const place = document.getElementById(id);
  place?.scrollIntoView();
  place?.focus({ preventScroll: true });
}

/** 본문의 다른 항목으로 가는 링크. 앱의 주소가 # 뒤를 쓰므로 주소는 그대로 두고 옮겨만 갑니다. */
export function JumpLink({ to, isCurrent = false, className, label, children }: JumpLinkProps) {
  return (
    <a href={`#${to}`} className={className} aria-label={label} aria-current={isCurrent ? "true" : undefined} onClick={(event) => {
      event.preventDefault();
      jumpTo(to);
    }}>
      {children}
    </a>
  );
}
