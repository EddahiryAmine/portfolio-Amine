import { useRef, useState } from "react";
import FA from "./fa.jsx";
import { api } from "./parts.jsx";

// CV du site : un PDF par langue. À l’envoi, la première page est dessinée dans le navigateur (pdf.js, chargé à la demande)
// pour fabriquer l’aperçu affiché sur le site, puis PDF + aperçu partent dans un seul commit.
const LANGS = [["fr", "Français", "CV_Amine_Eddahiry_FR.pdf"], ["en", "English", "CV_Amine_Eddahiry_EN.pdf"]];
const MAX = 2_000_000;
const ERRORS = {
  not_pdf: "Ce fichier n’est pas un PDF valide.", too_large: "PDF trop lourd (2 Mo maximum).", too_small: "PDF vide ou incomplet.",
  active_content: "Ce PDF contient du code actif (JavaScript). Réexporte-le depuis ton éditeur (LaTeX, Word…) sans script.",
};
const toB64 = (blob) => new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(",")[1]); fr.readAsDataURL(blob); });
const kb = (n) => (n == null ? "" : n > 1e6 ? (n / 1e6).toFixed(1).replace(".", ",") + " Mo" : Math.round(n / 1024) + " Ko");
const day = (d) => (d ? new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "");

// Première page du PDF -> image WebP (ou JPEG si le navigateur ne sait pas encoder le WebP).
async function renderFirstPage(bytes) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  // isEvalSupported: false, pour respecter la politique de sécurité du site (pas de code généré à la volée).
  const task = pdfjs.getDocument({ data: bytes, isEvalSupported: false });
  const doc = await task.promise;
  try {
    const page = await doc.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: 1075 / base.width });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width); canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    let blob = await new Promise((r) => canvas.toBlob(r, "image/webp", 0.82));
    if (!blob || blob.type !== "image/webp") blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    return { blob, pages: doc.numPages };
  } finally { task.destroy?.(); } // pdf.js v6 : on libère via la tâche de chargement (doc.destroy n'existe plus)
}

function CvCard({ lang, label, file, info, flash, onPublished, onDone }) {
  const [draft, setDraft] = useState(null), [busy, setBusy] = useState(false), input = useRef(null);

  const pick = async (f) => {
    if (!f) return;
    if (f.type && f.type !== "application/pdf") return flash("Choisis un fichier PDF.", true);
    if (f.size > MAX) return flash(ERRORS.too_large, true);
    const bytes = new Uint8Array(await f.arrayBuffer());
    if (String.fromCharCode(...bytes.slice(0, 5)) !== "%PDF-") return flash(ERRORS.not_pdf, true);
    setBusy(true);
    try {
      const { blob, pages } = await renderFirstPage(bytes.slice());
      setDraft({ file: f, blob, pages, url: URL.createObjectURL(blob) });
    } catch (e) {
      console.warn("Aperçu du PDF impossible :", e);
      // Aperçu impossible (PDF exotique) : on peut quand même envoyer le PDF, l’ancien aperçu reste affiché.
      setDraft({ file: f, blob: null, pages: null, url: null });
    }
    setBusy(false);
  };

  const publish = async () => {
    setBusy(true);
    const body = { lang, pdf: await toB64(draft.file), preview: draft.blob ? await toB64(draft.blob) : undefined };
    const r = await api("cv-upload", { method: "POST", body });
    setBusy(false);
    if (!r.ok) return flash(ERRORS[r.data.error] || (r.status === 401 ? "Session expirée, reconnecte-toi." : "Échec de l’envoi du CV."), true);
    flash(`CV ${label} envoyé. Il sera en ligne dans une minute environ.`);
    setDraft(null); onPublished?.(r.data.commit); onDone?.();
  };

  const current = info?.preview || null;
  return (
    <article className="cvm-card adm-card">
      <header className="cvm-h">
        <span className="cvm-flag">{lang.toUpperCase()}</span>
        <div><b>CV {label}</b><small>{file}</small></div>
        {info?.pdf && <a className="cvm-open" href={info.pdf} target="_blank" rel="noopener"><FA name="external" /> Ouvrir</a>}
      </header>

      <div className={"cvm-stage" + (draft ? " has" : "")} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}>
        {draft ? (
          draft.url ? <img src={draft.url} alt={`Aperçu du nouveau CV ${label}`} /> : <p className="cvm-none"><FA name="alert" /> Aperçu impossible pour ce PDF : il sera envoyé tel quel.</p>
        ) : current ? <img src={current} alt={`CV ${label} en ligne`} loading="lazy" /> : <p className="cvm-none">Aucun CV {label} pour l’instant.</p>}
        {busy && <span className="cvm-busy"><FA name="spinner" spin /> {draft ? "Envoi…" : "Lecture du PDF…"}</span>}
        {draft && <span className="cvm-new">Nouveau</span>}
      </div>

      {draft ? (
        <div className="cvm-draft">
          <p><FA name="ok" /> <b>{draft.file.name}</b> <small>{kb(draft.file.size)}{draft.pages ? `, ${draft.pages} page${draft.pages > 1 ? "s" : ""}` : ""}</small></p>
          <div className="adm-row-btns">
            <button type="button" className="ios-btn adm-primary" onClick={publish} disabled={busy}><FA name="upload" /> Publier ce CV</button>
            <button type="button" className="ios-btn adm-ghost" onClick={() => setDraft(null)} disabled={busy}>Annuler</button>
          </div>
        </div>
      ) : (
        <div className="cvm-foot">
          <small>{info?.updated ? <>Mis à jour le {day(info.updated)}</> : "Jamais mis à jour depuis l’admin"}{info?.size ? <>, {kb(info.size)}</> : null}</small>
          <button type="button" className="ios-btn adm-primary" onClick={() => input.current.click()} disabled={busy}><FA name="upload" /> Remplacer</button>
        </div>
      )}
      <input ref={input} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => { pick(e.target.files[0]); e.target.value = ""; }} />
    </article>
  );
}

export default function CvManager({ cv, flash, onPublished, reload }) {
  return (
    <div className="cvm">
      <p className="adm-muted cvm-lead">Dépose ton nouveau CV (PDF exporté depuis LaTeX, Word ou Canva). L’aperçu est créé automatiquement et le bouton « Télécharger mon CV » du site suit la langue du visiteur.</p>
      <div className="cvm-grid">
        {LANGS.map(([lang, label, file]) => <CvCard key={lang} lang={lang} label={label} file={file} info={cv?.[lang]} flash={flash} onPublished={onPublished} onDone={reload} />)}
      </div>
    </div>
  );
}
