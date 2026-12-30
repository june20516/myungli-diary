// 표지를 지나면 위에 붙는 항목 띠. 지금 읽는 항목에 밑줄이 갑니다.
import { useEffect, useMemo, useRef, useState } from "react";
import { t } from "../copy/ko.ts";

const ITEMS = ["glance", "year", "topics", "months", "calendar", "days"] as const;
export type StripItem = (typeof ITEMS)[number];

/** 화면 위쪽 이 비율 안에 들어온 마지막 항목을 읽는 중으로 봅니다. */
const READING_LINE = 0.3;

function readingItem(items: readonly StripItem[]): StripItem | undefined {
  const line = window.innerHeight * READING_LINE;
  return items.findLast((item) => (document.getElementById(item)?.getBoundingClientRect().top ?? Infinity) <= line);
}

/** 값이 없는 항목은 칸도 없습니다. */
export function Strip({ hasGlance, hasSpecial }: { readonly hasGlance: boolean; readonly hasSpecial: boolean }) {
  const items = useMemo(() => ITEMS.filter((item) => (hasGlance || item !== "glance") && (hasSpecial || item !== "days")), [hasGlance, hasSpecial]);
  const [current, setCurrent] = useState<StripItem | undefined>(items[0]);
  const strip = useRef<HTMLElement>(null);

  useEffect(() => {
    const update = () => { setCurrent(readingItem(items) ?? items[0]); };
    window.addEventListener("scroll", update, { passive: true });
    return () => { window.removeEventListener("scroll", update); };
  }, [items]);

  // 띠가 넘칠 때 지금 항목이 보이게 옆으로만 밉니다.
  useEffect(() => {
    const link = strip.current?.querySelector<HTMLElement>("[aria-current]");
    if (link !== null && link !== undefined) strip.current?.scrollTo({ left: link.offsetLeft - 12 });
  }, [current]);

  return (
    <nav className="strip" ref={strip} aria-labelledby="report-title">
      {items.map((item) => (
        <a key={item} href={`#${item}`} aria-current={item === current ? "true" : undefined} onClick={(event) => {
          // 앱의 주소가 # 뒤를 쓰므로 주소는 그대로 두고 옮겨만 갑니다.
          event.preventDefault();
          document.getElementById(item)?.scrollIntoView();
        }}>
          {t(`toss-report.strip.item.label.${item}`)}
        </a>
      ))}
    </nav>
  );
}
