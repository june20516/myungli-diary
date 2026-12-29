import type { ReactNode } from "react";
import type { RenderedText } from "./types.ts";
import { plain } from "./words.ts";

export function Read({ text }: { readonly text: RenderedText }) {
  return <p className="read">{plain(text)}</p>;
}

export function Paragraphs({ texts }: { readonly texts: readonly RenderedText[] }) {
  return texts.map((text, index) => <Read key={index} text={text} />);
}

export function Part({ id, title, children }: { readonly id?: string; readonly title: string; readonly children: ReactNode }) {
  return <section id={id} className="part"><h2 className="title">{title}</h2>{children}</section>;
}
