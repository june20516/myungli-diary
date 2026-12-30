// 막 위에 붙는 양과 소품 스티커. 뜻은 글에 다 있으므로 화면 낭독기는 읽지 않습니다.
import type { CSSProperties } from "react";
import type { Pose, Prop } from "./cast.ts";
import { Sheep } from "./sheep.tsx";

const PICTURES = import.meta.glob<string>("@design/web/toss/story/props/*.webp", { eager: true, query: "?url", import: "default" });
const pictureOf = (prop: Prop) => Object.entries(PICTURES).find(([path]) => path.endsWith(`/${prop}.webp`))?.[1];

/** 붙는 자리마다 조금씩 다르게 기울입니다. */
const TURNS = [8, -9, -6, 9, 5, -7];

export function Stickers({ pose, props }: { readonly pose: Pose; readonly props: readonly Prop[] }) {
  return (
    <div className="stickers" data-props={props.length} aria-hidden="true">
      <div className="sticker-stage">
        <div className="sticker cast"><Sheep pose={pose} /></div>
        {props.map((prop, index) => (
          <img key={prop} className="sticker prop" src={pictureOf(prop)} alt="" style={{ "--order": index + 1, "--turn": `${String(TURNS[index % TURNS.length])}deg` } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
