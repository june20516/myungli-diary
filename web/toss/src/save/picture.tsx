// 공유할 그림: 360×450을 세 배로 그린 PNG. 멈춘 막 위에 양과 받은 스티커, 글이 놓입니다. 이름과 사주는 넣지 않습니다.
import { t } from "../copy/ko.ts";
import { rarityCount } from "../report/report.tsx";
import type { NewYearReport } from "../report/types.ts";
import { plain } from "../report/words.ts";
import { receivedProps } from "../stickers/props.ts";
import { Stickers } from "../stickers/stickers.tsx";
import { AI_NOTICE } from "../switches.ts";
import { drawCanvas } from "./canvas.ts";
import { bakePictures } from "./pictures.ts";
import { shapesOf, type Shape } from "./shapes.ts";
import { onStage } from "./stage.ts";

const AREA = { x: 0, y: 0, width: 360, height: 450 } as const;
const SCALE = 3;

function Picture({ report }: { readonly report: NewYearReport }) {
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

function readPicture(stage: HTMLElement): readonly Shape[] {
  const picture = stage.querySelector(".picture");
  if (picture === null) throw new Error("그림의 자리를 찾지 못함");
  return shapesOf(picture);
}

export async function sharePicture(report: NewYearReport): Promise<Blob> {
  const shapes = await bakePictures(await onStage(<Picture report={report} />, readPicture));
  const canvas = drawCanvas(shapes, AREA, SCALE);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => { if (blob === null) reject(new Error("그림을 만들지 못함")); else resolve(blob); }, "image/png");
  });
}
