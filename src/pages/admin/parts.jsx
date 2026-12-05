import { useMemo, useRef, useState } from "react";
import FA from "./fa.jsx";
import { PHOTO_TAGS } from "./schema.js";

// Briques de l'espace admin : appel API, champs de formulaire, gestion des photos.
const PHOTO_URLS = import.meta.glob("../../assets/photos/*.{jpg,jpeg,png,webp,avif}", { eager: true, query: "?url", import: "default" });
const THUMB_URLS = import.meta.glob("../../assets/photos/thumbs/*.{jpg,jpeg,png,webp,avif}", { eager: true, query: "?url", import: "default" });
const find = (urls, key) => Object.entries(urls).find(([p]) => p.split("/").pop().replace(/\.[^.]+$/, "") === key)?.[1];
export const localPhoto = (key) => find(THUMB_URLS, key) || find(PHOTO_URLS, key); // version mini si elle existe

export async function api(action, { method = "GET", body } = {}) {
  const r = await fetch(`/api/admin?action=${action}`, {
    method, credentials: "same-origin", headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = await r.json(); } catch { /* réponse vide */ }
  return { status: r.status, ok: r.ok, data };
}

export const asI18n = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : { fr: v ?? "", en: v ?? "" });
export const label18 = (v) => (typeof v === "object" && v ? v.fr || v.en : v) || "Sans titre";

// ---------- Champ de formulaire selon son type ----------
export function Field({ def, value, onChange }) {
  const [key, label, type, options] = def;
  const id = useMemo(() => "f" + Math.random().toString(36).slice(2), []);
  if (type === "bool") {
    return (
      <label className="adm-bool">
        <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} /><span className="ios-switch" aria-hidden="true" /><span>{label}</span>
      </label>
    );
  }
  if (type === "i18n" || type === "i18nArea") {
    const v = asI18n(value), Tag = type === "i18nArea" ? "textarea" : "input";
    return (
      <div className="adm-field">
        <span>{label}</span>
        <div className="adm-i18n">
          {["fr", "en"].map((l) => (
            <label key={l}><b>{l.toUpperCase()}</b><Tag rows={type === "i18nArea" ? 4 : undefined} value={v[l] || ""} onChange={(e) => onChange({ ...v, [l]: e.target.value })} maxLength={5000} /></label>
          ))}
        </div>
      </div>
    );
  }
  if (type === "tags") {
    const list = Array.isArray(value) ? value : [];
    return (
      <div className="adm-field">
        <span>{label}</span>
        <div className="adm-tags">
          {list.map((t, i) => <span key={t + i}>{t}<button type="button" onClick={() => onChange(list.filter((_, k) => k !== i))} aria-label={`Retirer ${t}`}>×</button></span>)}
          <input placeholder="Ajouter + Entrée" onKeyDown={(e) => { if (e.key === "Enter" && e.currentTarget.value.trim()) { e.preventDefault(); onChange([...list, e.currentTarget.value.trim()]); e.currentTarget.value = ""; } }} />
        </div>
      </div>
    );
  }
  if (type === "select") {
    return (
      <label className="adm-field" htmlFor={id}><span>{label}</span>
        <select id={id} value={value ?? ""} onChange={(e) => onChange(e.target.value || undefined)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </label>
    );
  }
  const bad = type === "url" && value && !/^(https:\/\/|mailto:)/.test(value);
  return (
    <label className={"adm-field" + (bad ? " bad" : "")} htmlFor={id}><span>{label}</span>
      {type === "textarea" ? <textarea id={id} rows={4} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
        : <input id={id} type={type === "number" ? "number" : type === "color" ? "color" : "text"} value={value ?? ""} placeholder={type === "url" ? "https://…" : ""}
          onChange={(e) => onChange(type === "number" ? (e.target.value === "" ? 0 : Number(e.target.value)) : e.target.value || (type === "url" ? undefined : ""))} />}
      {bad && <em>Le lien doit commencer par https://</em>}
    </label>
  );
}

// ---------- Photos ----------
async function prepareImage(file) {
  const img = await createImageBitmap(file);
  const max = 1800, s = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.85));
  const toB64 = (b) => new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(",")[1]); fr.readAsDataURL(b); });
  // Versions allégées pour le site : « mini » (480 px) et « moyenne » (1080 px), en WebP si le navigateur sait le faire.
  const small = async (max, q) => {
    const k = Math.min(1, max / Math.max(img.width, img.height)), cv = document.createElement("canvas");
    cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
    const x = cv.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(img, 0, 0, cv.width, cv.height);
    let b = await new Promise((r) => cv.toBlob(r, "image/webp", q));
    if (!b || b.type !== "image/webp") b = await new Promise((r) => cv.toBlob(r, "image/jpeg", q));
    return toB64(b);
  };
  const [b64, thumb, md] = await Promise.all([toB64(blob), small(480, 0.72), small(1080, 0.78)]);
  return { b64, thumb, md, ratio: +(img.width / img.height).toFixed(3), preview: URL.createObjectURL(blob), kb: Math.round(blob.size / 1024) };
}

export function Photos({ photos, setPhotos, files, flash, reload, onPublished }) {
  const [draft, setDraft] = useState(null), [busy, setBusy] = useState(""), input = useRef(null);
  const pick = async (f) => { if (!f) return; if (!/^image\//.test(f.type)) return flash("Choisis une image.", true); setDraft({ ...(await prepareImage(f)), fr: "", en: "", tags: [] }); };
  const upload = async () => {
    if (!draft.fr.trim()) return flash("Ajoute un titre.", true);
    setBusy("add");
    const r = await api("photo-add", { method: "POST", body: { image: draft.b64, thumb: draft.thumb, md: draft.md, title: { fr: draft.fr, en: draft.en }, tags: draft.tags, ratio: draft.ratio } });
    setBusy("");
    if (!r.ok) return flash(r.data.error === "too_large" ? "Image trop lourde." : "Échec de l’envoi.", true);
    setDraft(null); reload(); onPublished?.(r.data.commit);
  };
  const remove = async (key) => {
    if (busy && !busy.startsWith("confirm-")) return;
    if (busy !== "confirm-" + key) { setBusy("confirm-" + key); setTimeout(() => setBusy((b) => (b === "confirm-" + key ? "" : b)), 3000); return; }
    setBusy("del");
    const r = await api("photo-delete", { method: "POST", body: { key } });
    setBusy("");
    if (!r.ok) return flash("Échec de la suppression.", true);
    reload(); onPublished?.(r.data.commit);
  };
  const keys = Object.keys(photos);
  return (
    <div>
      <div className={"adm-drop" + (draft ? " has" : "")} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}>
        {!draft ? (
          <button type="button" onClick={() => input.current.click()}><FA name="upload" /><b>Ajouter une photo</b><small>Glisse une image ici ou clique (elle sera optimisée automatiquement)</small></button>
        ) : (
          <div className="adm-draft">
            <img src={draft.preview} alt="" />
            <div>
              <label className="adm-field"><span>Titre (FR)</span><input value={draft.fr} onChange={(e) => setDraft({ ...draft, fr: e.target.value })} maxLength={120} /></label>
              <label className="adm-field"><span>Titre (EN)</span><input value={draft.en} onChange={(e) => setDraft({ ...draft, en: e.target.value })} maxLength={120} /></label>
              <div className="adm-chips">{PHOTO_TAGS.map(([k, l]) => <button type="button" key={k} className={draft.tags.includes(k) ? "on" : ""} onClick={() => setDraft({ ...draft, tags: draft.tags.includes(k) ? draft.tags.filter((t) => t !== k) : [...draft.tags, k] })}>{l}</button>)}</div>
              <small className="adm-muted">{draft.kb} Ko · format {draft.ratio > 1 ? "paysage" : "portrait"}</small>
              <div className="adm-row-btns"><button type="button" className="ios-btn adm-primary" onClick={upload} disabled={busy === "add"}>{busy === "add" ? "Envoi…" : "Publier la photo"}</button><button type="button" className="ios-btn adm-ghost" onClick={() => setDraft(null)}>Annuler</button></div>
            </div>
          </div>
        )}
        <input ref={input} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files[0])} />
      </div>
      <p className="adm-muted">{keys.length} photos. Titres et tags modifiables ci-dessous (bouton « Publier » en haut).</p>
      <div className="adm-pgrid">
        {keys.map((k) => {
          const v = photos[k], src = localPhoto(k);
          return (
            <div key={k} className="adm-pcard">
              <div className="adm-pimg">{src ? <img src={src} alt="" loading="lazy" /> : <span>{files.some((f) => f.startsWith(k + ".")) ? "Nouvelle (après mise en ligne)" : "—"}</span>}</div>
              <input value={v.title || ""} onChange={(e) => setPhotos({ ...photos, [k]: { ...v, title: e.target.value } })} aria-label="Titre FR" placeholder="Titre FR" />
              <input value={v.title_en || ""} onChange={(e) => setPhotos({ ...photos, [k]: { ...v, title_en: e.target.value } })} aria-label="Titre EN" placeholder="Titre EN" />
              <div className="adm-chips sm">{PHOTO_TAGS.map(([t, l]) => <button type="button" key={t} className={(v.tags || []).includes(t) ? "on" : ""} onClick={() => setPhotos({ ...photos, [k]: { ...v, tags: (v.tags || []).includes(t) ? v.tags.filter((x) => x !== t) : [...(v.tags || []), t] } })}>{l}</button>)}</div>
              <button type="button" className={"adm-del" + (busy === "confirm-" + k ? " confirm" : "")} onClick={() => remove(k)}>{busy === "confirm-" + k ? "Confirmer la suppression" : "Supprimer"}</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

