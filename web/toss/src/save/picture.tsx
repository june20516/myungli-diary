// 공유할 그림: 360×450을 세 배로 그린 PNG. 이름과 사주는 넣지 않습니다.
import { t } from "../copy/ko.ts";
import { rarityCount } from "../report/report.tsx";
import type { NewYearReport } from "../report/types.ts";
import { Wheel } from "../report/wheel.tsx";
import { plain } from "../report/words.ts";
import { drawCanvas } from "./canvas.ts";
import { shapesOf } from "./shapes.ts";
import { onStage } from "./stage.ts";

const AREA = { x: 0, y: 0, width: 360, height: 450 } as const;
const SCALE = 3;

function Picture({ report: { calendar, theme, rarity } }: { readonly report: NewYearReport }) {
  return (
    <div className="picture">
      <Wheel levels={calendar.days.map(({ luckLevel }) => luckLevel)} />
      <p className="hero">{plain(theme.title)}</p>
      {rarity !== undefined && <p className="subtitle">{rarityCount(rarity, "toss-save.image.count")}</p>}
      <p className="note">{t("toss-save.image.source")}</p>
    </div>
  );
}

export async function sharePicture(report: NewYearReport): Promise<Blob> {
  const shapes = await onStage(<Picture report={report} />, (stage) => shapesOf(stage.firstElementChild ?? stage));
  const canvas = drawCanvas(shapes, AREA, SCALE);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => { if (blob === null) reject(new Error("그림을 만들지 못함")); else resolve(blob); }, "image/png");
  });
}
