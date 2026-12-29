// 표지를 지나면 위에 붙는 항목 띠. 지금 읽는 항목에 밑줄이 갑니다.
import { useEffect, useRef, useState } from "react";
import { t } from "../copy/ko.ts";

const ITEMS = ["year", "topics", "months", "calendar", "special"] as const;
export type StripItem = (typeof ITEMS)[number];

/** 화면 위쪽 이 비율 안에 들어온 마지막 항목을 읽는 중으로 봅니다. */
const READING_LINE = 0.3;

function readingItem(items: readonly StripItem[]): StripItem | undefined {
  const line = window.innerHeight * READING_LINE;
  return items.findLast((item) => (document.getElementById(item)?.getBoundingClientRect().top ?? Infinity) <= line);
}

export function Strip({ hasSpecial }: { readonly hasSpecial: boolean }) {
  const [current, setCurrent] = useState<StripItem>("year");
  const strip = useRef<HTMLElement>(null);

  useEffect(() => {
    const items = ITEMS.filter((item) => hasSpecial || item !== "special");
    const update = () => { setCurrent(readingItem(items) ?? "year"); };
    window.addEventListener("scroll", update, { passive: true });
    return () => { window.removeEventListener("scroll", update); };
  }, [hasSpecial]);

  // 띠가 넘칠 때 지금 항목이 보이게 옆으로만 밉니다.
  useEffect(() => {
    const link = strip.current?.querySelector<HTMLElement>("[aria-current]");
    if (link !== null && link !== undefined) strip.current?.scrollTo({ left: link.offsetLeft - 12 });
  }, [current]);

  return (
    <nav className="strip" ref={strip} aria-label={t("toss-report.strip.group.label")}>
      {ITEMS.filter((item) => hasSpecial || item !== "special").map((item) => (
        <a key={item} href={`#${item}`} aria-current={item === current ? "true" : undefined} onClick={(event) => {
          // 앱의 주소가 # 뒤를 쓰므로 주소는 그대로 두고 옮겨만 갑니다.
          event.preventDefault();
          document.getElementById(item)?.scrollIntoView();
        }}>
          {t(`toss-report.strip.${item}.label`)}
        </a>
      ))}
    </nav>
  );
}
