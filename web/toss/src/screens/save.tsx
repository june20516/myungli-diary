import { useState } from "react";
import { useNavigate, useOutletContext } from "react-router";
import { t } from "../copy/ko.ts";
import { Modal } from "../parts/basics.tsx";
import type { NewYearReport } from "../report/types.ts";
import { Wheel } from "../report/wheel.tsx";
import { base64Of } from "../save/base64.ts";
import { useApp } from "../state/app-state.tsx";

/** 내려받기 시트를 여는 리포트 화면이 넘기는 값. */
export interface SaveOutlet {
  readonly name: string;
  readonly report: NewYearReport;
  readonly onSaved: () => void;
}

type Target = "file" | "picture";

/** 그리는 코드와 글꼴은 처음 누를 때 받습니다. */
async function make(target: Target, name: string, report: NewYearReport): Promise<{ readonly blob: Blob; readonly fileName: string }> {
  // 이름과 해만 씁니다. 파일 이름에 쓸 수 없는 글자는 뺍니다.
  const fileName = t("toss-report.cover.title", { name: name.replaceAll(/[\\/:*?"<>|]/g, "") });
  if (target === "file") return { blob: await (await import("../save/file.tsx")).reportPdf(name, report), fileName: `${fileName}.pdf` };
  // 그림은 다른 사람에게 보내므로 파일 이름에도 이름을 넣지 않습니다.
  return { blob: await (await import("../save/picture.tsx")).sharePicture(report), fileName: "2027.png" };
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
  const levels = report.calendar.days.map(({ luckLevel }) => luckLevel);

  const close = () => { if (saving === null) void navigate(-1); };
  const save = async (target: Target) => {
    setSaving(target);
    setFailed(null);
    try {
      const { blob, fileName } = await make(target, name, report);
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
  const problem = (target: Target) => failed === target && <p className="error" role="status">{t("toss-save.failed.note")}</p>;

  return (
    <Modal sheet label={t("toss-save.title.head")} onClose={close}>
      <div className="sheet-top">
        <h2 className="title">{t("toss-save.title.head")}</h2>
        <button type="button" className="text-btn" disabled={saving !== null} onClick={close}>{t("toss-save.close.label")}</button>
      </div>
      <section className="give">
        <div className="give-top">
          <span className="leaf stack"><Wheel levels={levels} /></span>
          <div><h3 className="subtitle">{t("toss-save.file.title")}</h3><p>{t("toss-save.file.body")}</p></div>
        </div>
        {problem("file")}
        {saveButton("file", "fill", t("toss-save.file.cta"))}
      </section>
      <section className="give">
        <div className="give-top">
          <span className="leaf"><Wheel levels={levels} /></span>
          <div><h3 className="subtitle">{t("toss-save.image.title")}</h3><p>{t("toss-save.image.body")}</p></div>
        </div>
        {problem("picture")}
        <div className="two">
          {saveButton("picture", "soft", t("toss-save.image.cta"))}
          <button type="button" className="btn soft" disabled={saving !== null} onClick={share}>{t("toss-save.share.cta")}</button>
        </div>
      </section>
    </Modal>
  );
}
