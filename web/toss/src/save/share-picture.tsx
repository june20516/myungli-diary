// 공유할 그림을 세 배로 그린 PNG로 만듭니다.
import type { NewYearReport } from "../report/types.ts";
import { drawCanvas } from "./canvas.ts";
import { Picture } from "./picture.tsx";
import { bakePictures } from "./pictures.ts";
import { shapesOf, type Shape } from "./shapes.ts";
import { onStage } from "./stage.ts";

const AREA = { x: 0, y: 0, width: 360, height: 450 } as const;
const SCALE = 3;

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
