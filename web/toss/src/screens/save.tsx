import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router";
import { t } from "../copy/ko.ts";
import { Modal } from "../parts/basics.tsx";
import { rarityCount } from "../report/report.tsx";
import type { NewYearReport } from "../report/types.ts";
import { plain } from "../report/words.ts";
import { base64Of } from "../save/base64.ts";
import { useApp } from "../state/app-state.tsx";

/** 내려받기 시트를 여는 리포트 화면이 넘기는 값. */
export interface SaveOutlet {
  readonly name: string;
  readonly report: NewYearReport;
  readonly onSaved: () => void;
}

type Target = "file" | "picture";

interface Made {
  readonly blob: Blob;
  readonly fileName: string;
}

/** 그리는 코드와 글꼴은 처음 누를 때 받습니다. */
async function make(target: Target, name: string, report: NewYearReport): Promise<Made> {
  // 이름과 해만 씁니다. 파일 이름에 쓸 수 없는 글자는 뺍니다.
  const fileName = t("toss-report.cover.title", { name: name.replaceAll(/[\\/:*?"<>|]/g, "") });
  if (target === "file") return { blob: await (await import("../save/file.tsx")).reportPdf(name, report), fileName: `${fileName}.pdf` };
  // 그림은 다른 사람에게 보내므로 파일 이름에도 이름을 넣지 않습니다.
  return { blob: await (await import("../save/share-picture.tsx")).sharePicture(report), fileName: "2027.png" };
}

type Preview = "making" | "failed" | (Made & { readonly url: string });

/** 시트를 열 때 공유할 그림을 만들어 보이고, 저장할 때도 그 그림을 씁니다. */
function usePreview(name: string, report: NewYearReport): Preview {
  const [preview, setPreview] = useState<Preview>("making");
  useEffect(() => {
    let closed = false;
    let url: string | null = null;
    make("picture", name, report).then((made) => {
      if (closed) return;
      url = URL.createObjectURL(made.blob);
      setPreview({ ...made, url });
    }, () => { if (!closed) setPreview("failed"); });
    return () => {
      closed = true;
      if (url !== null) URL.revokeObjectURL(url);
    };
  }, [name, report]);
  return preview;
}

/** 만들지 못했으면 자리를 두지 않습니다. 저장 버튼을 누르면 다시 만듭니다. */
function PicturePreview({ preview, report: { theme, rarity } }: { readonly preview: Preview; readonly report: NewYearReport }) {
  if (preview === "failed") return null;
  if (preview === "making") return <span className="preview" />;
  const words = [plain(theme.title), ...(rarity === undefined ? [] : [rarityCount(rarity, "toss-save.image.count")])];
  return <img className="preview" src={preview.url} alt={words.join(". ")} />;
}

function shareMessage({ rarity }: NewYearReport): string {
  if (rarity === undefined || rarity.under) return t("toss-home.hero.title");
  return t("toss-save.share.message", { n: rarity.oneIn.toLocaleString("ko") });
}

export function SaveSheet() {
  const { deps: { toss } } = useApp();
  const { name, report, onSaved } = useOutletContext<SaveOutlet>();
  const navigate = useNavigate();
  const [saving, setSaving] = useState<Target | null>(null);
  const [failed, setFailed] = useState<Target | null>(null);

  const preview = usePreview(name, report);

  const close = () => { if (saving === null) void navigate(-1); };
  const save = async (target: Target) => {
    setSaving(target);
    setFailed(null);
    try {
      const { blob, fileName } = target === "picture" && typeof preview === "object" ? preview : await make(target, name, report);
      await toss.saveFile({ base64: await base64Of(blob), name: fileName, mimeType: blob.type });
      onSaved();
    } catch {
      setFailed(target);
      setSaving(null);
    }
  };
  // 공유 창을 닫은 것과 못 연 것을 구분할 수 없어, 어느 쪽이든 시트를 그대로 둡니다.
  const share = () => { toss.share(shareMessage(report)).catch(() => undefined); };

  const saveButton = (target: Target, look: string, label: string) => (
    <button type="button" className={saving === target ? `btn ${look} breathe` : `btn ${look}`} disabled={saving !== null} aria-busy={saving === target} onClick={() => { void save(target); }}>
      {saving === target ? t("toss-save.saving.note") : label}
    </button>
  );
  const problem = (target: Target) => failed === target && <p className="error wide" role="status">{t("toss-save.failed.note")}</p>;

  return (
    <Modal sheet label={t("toss-save.title.head")} onClose={close}>
      <div className="sheet-top">
        <h2 className="title">{t("toss-save.title.head")}</h2>
        <button type="button" className="text-btn" disabled={saving !== null} onClick={close}>{t("toss-save.close.label")}</button>
      </div>
      <section className="give">
        <div><h3 className="subtitle">{t("toss-save.file.title")}</h3><p>{t("toss-save.file.body")}</p></div>
        {problem("file")}
        {saveButton("file", "fill", t("toss-save.file.cta"))}
      </section>
      <section className="give">
        <div><h3 className="subtitle">{t("toss-save.image.title")}</h3><p>{t("toss-save.image.body")}</p></div>
        <PicturePreview preview={preview} report={report} />
        {problem("picture")}
        {saveButton("picture", "soft", t("toss-save.image.cta"))}
      </section>
      <section className="give">
        <p className="wide">{t("toss-save.share.body")}</p>
        <button type="button" className="btn soft" disabled={saving !== null} onClick={share}>{t("toss-save.share.cta")}</button>
      </section>
    </Modal>
  );
}
