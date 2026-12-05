import { useEffect, useState } from "react";
import FA from "./fa.jsx";
import { api } from "./parts.jsx";

// Modération des avis laissés par les visiteurs (branche GitHub « feedback » : aucune reconstruction du site).
const STATUS = { published: ["Publié", "ok"], pending: ["En attente", "clock"], hidden: ["Masqué", "eyeOff"] };
const REL = { visitor: "Visiteur", recruiter: "Recruteur", colleague: "Collègue", manager: "Manager", mentor: "Encadrant", client: "Client", classmate: "Camarade", other: "Autre" };
const FILTERS = [["all", "Tous"], ["pending", "En attente"], ["published", "Publiés"], ["hidden", "Masqués"]];

export default function VisitorReviews({ flash }) {
  const [state, setState] = useState("loading"); // loading | ready | error
  const [orig, setOrig] = useState(null), [inbox, setInbox] = useState(null), [sha, setSha] = useState(null);
  const [filter, setFilter] = useState("all"), [open, setOpen] = useState(null), [confirm, setConfirm] = useState(null), [saving, setSaving] = useState(false);

  async function load() {
    setState("loading");
    const r = await api("feedback");
    if (!r.ok) { setState("error"); return; }
    setInbox(r.data.inbox); setOrig(JSON.stringify(r.data.inbox)); setSha(r.data.sha); setState("ready");
  }
  useEffect(() => { load(); }, []);

  if (state === "loading") return <div className="adm-card vr-empty"><FA name="spinner" spin /> Chargement des avis…</div>;
  if (state === "error") return <div className="adm-card vr-empty"><FA name="alert" /> Impossible de charger les avis. <button className="ios-btn adm-ghost" onClick={load}>Réessayer</button></div>;

  const dirty = JSON.stringify(inbox) !== orig;
  const set = (id, patch) => setInbox({ ...inbox, entries: inbox.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) });
  const remove = (id) => {
    if (confirm !== id) { setConfirm(id); setTimeout(() => setConfirm((c) => (c === id ? null : c)), 3000); return; }
    setInbox({ ...inbox, entries: inbox.entries.filter((e) => e.id !== id) }); setConfirm(null); setOpen(null);
  };
  const save = async () => {
    setSaving(true);
    const r = await api("feedback-save", { method: "POST", body: { inbox, sha } });
    setSaving(false);
    if (r.ok) { flash("Avis enregistrés. Le site est à jour d’ici 30 secondes environ."); await load(); return; }
    if (r.status === 409) return flash("Un nouvel avis vient d’arriver. Recharge la liste puis refais tes changements.", true);
    flash(r.data?.detail ? `Refusé : ${r.data.detail}` : "Échec de l’enregistrement.", true);
  };
  const count = (k) => (k === "all" ? inbox.entries.length : inbox.entries.filter((e) => e.status === k).length);
  const list = inbox.entries.filter((e) => filter === "all" || e.status === filter);

  return (
    <div className="vr">
      <div className="adm-card vr-top">
        <label className="adm-bool">
          <input type="checkbox" checked={inbox.settings.autoPublish} onChange={(e) => setInbox({ ...inbox, settings: { ...inbox.settings, autoPublish: e.target.checked } })} />
          <span className="ios-switch" aria-hidden="true" />
          <span><b>Publication automatique</b><small>{inbox.settings.autoPublish ? "Les nouveaux avis s’affichent tout de suite sur le site." : "Les nouveaux avis attendent ta validation."}</small></span>
        </label>
        <div className="vr-save">
          {dirty && <span className="adm-status dirty"><FA name="alert" /> Non enregistré</span>}
          <button className="ios-btn adm-ghost" onClick={load} disabled={saving}><FA name="refresh" /> Actualiser</button>
          <button className="ios-btn adm-primary" onClick={save} disabled={!dirty || saving}>{saving ? <><FA name="spinner" spin /> Envoi…</> : <><FA name="upload" /> Enregistrer</>}</button>
        </div>
      </div>

      <div className="vr-filters" role="tablist">
        {FILTERS.map(([k, l]) => <button key={k} role="tab" aria-selected={filter === k} className={filter === k ? "on" : ""} onClick={() => setFilter(k)}>{l}<span>{count(k)}</span></button>)}
      </div>

      {list.length === 0 && <div className="adm-card vr-empty"><FA name="chat" /> {inbox.entries.length ? "Aucun avis dans cette catégorie." : "Aucun avis pour l’instant. Ils apparaîtront ici dès qu’un visiteur en laissera un."}</div>}

      {list.map((e) => {
        const [label, icon] = STATUS[e.status];
        const isOpen = open === e.id;
        return (
          <article key={e.id} className={"adm-card vr-item s-" + e.status + (isOpen ? " open" : "")}>
            <header className="vr-h">
              <span className="vr-av">{e.name ? e.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase() : "?"}</span>
              <div className="vr-who">
                <b>{e.name || "Visiteur (anonyme)"}</b>
                <small>{[e.role, REL[e.relation], new Date(e.date).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })].filter(Boolean).join(" · ")}</small>
              </div>
              <span className="vr-stars" aria-label={e.rating + "/5"}>{"★".repeat(e.rating)}<i>{"★".repeat(5 - e.rating)}</i></span>
              <span className={"vr-badge " + e.status}><FA name={icon} /> {label}</span>
            </header>
            {!isOpen && <p className="vr-msg">{e.message}</p>}
            {isOpen && (
              <div className="vr-edit">
                <div className="adm-grid2">
                  <label className="adm-field"><span>Nom</span><input value={e.name} maxLength={60} onChange={(v) => set(e.id, { name: v.target.value })} placeholder="Vide = anonyme" /></label>
                  <label className="adm-field"><span>Poste ou entreprise</span><input value={e.role} maxLength={80} onChange={(v) => set(e.id, { role: v.target.value })} /></label>
                </div>
                <label className="adm-field"><span>Message</span><textarea rows={4} value={e.message} maxLength={800} onChange={(v) => set(e.id, { message: v.target.value })} /></label>
                <div className="vr-rate">Note :{[1, 2, 3, 4, 5].map((n) => <button key={n} className={n <= e.rating ? "on" : ""} onClick={() => set(e.id, { rating: n })} aria-label={n + "/5"}>★</button>)}</div>
              </div>
            )}
            <div className="adm-row-btns vr-actions">
              {e.status !== "published" && <button className="ios-btn adm-ghost" onClick={() => set(e.id, { status: "published" })}><FA name="ok" /> Publier</button>}
              {e.status !== "hidden" && <button className="ios-btn adm-ghost" onClick={() => set(e.id, { status: "hidden" })}><FA name="eyeOff" /> Masquer</button>}
              <button className="ios-btn adm-ghost" onClick={() => setOpen(isOpen ? null : e.id)}><FA name="edit" /> {isOpen ? "Fermer" : "Modifier"}</button>
              <button className={"ios-btn adm-danger" + (confirm === e.id ? " confirm" : "")} onClick={() => remove(e.id)}><FA name="trash" /> {confirm === e.id ? "Confirmer" : "Supprimer"}</button>
            </div>
          </article>
        );
      })}
      <p className="adm-muted">Les changements ne reconstruisent pas le site : ils sont visibles en ligne environ 30 secondes après « Enregistrer ».</p>
    </div>
  );
}
