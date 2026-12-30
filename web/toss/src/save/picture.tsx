// 공유할 그림의 모습(360×450). 멈춘 막 위에 양과 받은 스티커, 글이 놓입니다. 이름과 사주는 넣지 않습니다.
import { t } from "../copy/ko.ts";
import { rarityCount } from "../report/report.tsx";
import type { NewYearReport } from "../report/types.ts";
import { plain } from "../report/words.ts";
import { receivedProps } from "../stickers/props.ts";
import { Stickers } from "../stickers/stickers.tsx";
import { AI_NOTICE } from "../switches.ts";

export function Picture({ report }: { readonly report: NewYearReport }) {
  const { theme, rarity } = report;
  return (
    <div className="picture film">
      <div className="sheep-stage"><Stickers picture={{ kind: "share", props: receivedProps(report) }} moving={false} /></div>
      <p className="hero">{plain(theme.title)}</p>
      {rarity !== undefined && <><p className="subtitle">{rarityCount(rarity, "toss-save.image.count")}</p><p className="note">{t("toss-save.image.count.note")}</p></>}
      <p className="note source">{t("toss-save.image.source")}</p>
      {AI_NOTICE && <p className="note">{t("toss-save.image.ai.note")}</p>}
    </div>
  );
}
