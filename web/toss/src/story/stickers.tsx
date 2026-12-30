// 막 위에 붙는 양과 소품 스티커. 뜻은 글에 다 있으므로 화면 낭독기는 읽지 않습니다.
import type { CSSProperties } from "react";
import type { Prop, Scene } from "./scenes.ts";

/** 투명한 바탕의 그림 주소. 지휘가 주는 그림이 오면 채웁니다(#1991). 없는 그림은 자리째 빠집니다. */
const SHEEP: Partial<Record<Scene["kind"], string>> = {};
const PROPS: Partial<Record<Prop, string>> = {};

export function Stickers({ scene: { kind, props } }: { readonly scene: Scene }) {
  const pictures = [SHEEP[kind], ...props.map((prop) => PROPS[prop])].filter((src) => src !== undefined);
  if (pictures.length === 0) return null;
  return (
    <div className="stickers" data-count={pictures.length} aria-hidden="true">
      {pictures.map((src, order) => <img key={src} className="sticker" src={src} alt="" style={{ "--order": order } as CSSProperties} />)}
    </div>
  );
}
