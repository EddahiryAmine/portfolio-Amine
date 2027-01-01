import { useEffect, useRef, useState } from "react";
import FA from "./fa.jsx";
import Login from "./Login.jsx";
import VisitorReviews from "./VisitorReviews.jsx";
import CvManager from "./CvManager.jsx";
import { SECTIONS } from "./schema.js";
import { Field, Photos, api, label18 } from "./parts.jsx";
import portrait from "../../assets/amine.webp";
import cover from "../../assets/bg/admin-cover.webp";

// Espace admin (/admin). Toute la sécurité est côté serveur (api/admin.js) : cette page n'est qu'une interface.
const NAME = "Amine";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Fond animé (aurore + grille + particules) ----------
function Backdrop() {
  return (
    <div className="ax-bg" aria-hidden="true">
      <i className="b1" /><i className="b2" /><i className="b3" />
      <span className="ax-grid" />
      {Array.from({ length: 18 }, (_, k) => <b key={k} style={{ "--x": (k * 53) % 100 + "%", "--d": (k % 7) * 1.3 + "s", "--s": 6 + (k % 5) * 2 + "s" }} />)}
    </div>
  );
}

// ---------- Avatar avec anneau (états : idle, scan, ok, err, lock) ----------
function Avatar({ state, size = 132 }) {
  return (
    <div className={"ax-avatar " + state} style={{ "--sz": size + "px" }}>
      <svg className="ax-ring" viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="56" className="track" />
        <circle cx="60" cy="60" r="56" className="prog" pathLength="100" />
        {Array.from({ length: 36 }, (_, k) => <line key={k} x1="60" y1="2" x2="60" y2={k % 3 ? 6 : 9} transform={`rotate(${k * 10} 60 60)`} className="tick" />)}
      </svg>
      <img src={portrait} alt="" />
      <span className="ax-scan" aria-hidden="true" />
      <span className="ax-badge" aria-hidden="true">
        {state === "ok" ? <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7" /></svg>
          : state === "err" ? <svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7 7 17" /></svg>
          : <svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2" /><path className="shackle" d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>}
      </span>
    </div>
  );
}

// ---------- Séquence « Bienvenue » / « À bientôt » (plein écran, façon vidéo) ----------
function Cinematic({ kind, onEnd }) {
  const canvas = useRef(null);
  useEffect(() => {
    if (reduced()) { const t = setTimeout(onEnd, 900); return () => clearTimeout(t); }
    const c = canvas.current, x = c.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1);
    const W = (c.width = innerWidth * dpr), H = (c.height = innerHeight * dpr);
    const welcome = kind === "welcome", cx = W / 2, cy = H * 0.42;
    const P = Array.from({ length: 220 }, () => {
      const a = Math.random() * Math.PI * 2, sp = (welcome ? 2 : 0.6) + Math.random() * (welcome ? 9 : 3);
      return { a, r: welcome ? 0 : 260 * dpr + Math.random() * 300 * dpr, sp, s: (1 + Math.random() * 2.2) * dpr, h: welcome ? 205 + Math.random() * 60 : 15 + Math.random() * 30 };
    });
    let raf, t0 = performance.now();
    const tick = (now) => {
      const t = (now - t0) / 1000;
      x.fillStyle = welcome ? "rgba(4,6,14,0.22)" : "rgba(4,6,14,0.28)"; x.fillRect(0, 0, W, H);
      for (const p of P) {
        p.r += welcome ? p.sp * dpr * Math.max(0.15, 1.6 - t) : -p.sp * dpr * 0.9;
        if (!welcome && p.r < 0) p.r = 0;
        const px = cx + Math.cos(p.a + t * 0.3) * p.r, py = cy + Math.sin(p.a + t * 0.3) * p.r;
        x.fillStyle = `hsla(${p.h},90%,${welcome ? 70 : 60}%,${welcome ? Math.max(0, 1 - t / 3) : Math.min(1, p.r / (200 * dpr))})`;
        x.beginPath(); x.arc(px, py, p.s, 0, 7); x.fill();
      }
      if (t < 3.6) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const end = setTimeout(onEnd, welcome ? 3300 : 3000);
    return () => { cancelAnimationFrame(raf); clearTimeout(end); };
  }, []);
  const welcome = kind === "welcome";
  const word = welcome ? NAME : "À bientôt";
  return (
    <div className={"ax-cine " + kind} onClick={onEnd} role="status" aria-live="polite">
      <canvas ref={canvas} aria-hidden="true" />
      <div className="ax-cine-in">
        <Avatar state={welcome ? "ok" : "lock"} size={150} />
        <small>{welcome ? "Identité vérifiée · accès autorisé" : "Session fermée · données protégées"}</small>
        <h2>{welcome && <em>Bienvenue,&nbsp;</em>}{[...word].map((ch, i) => <span key={i} style={{ "--i": i }}>{ch === " " ? " " : ch}</span>)}</h2>
        <p>{welcome ? "Tout est prêt. Bonne session." : `Merci ${NAME}, à la prochaine.`}</p>
        <i className="ax-cine-bar" />
      </div>
      <span className="ax-skip">Toucher pour passer</span>
    </div>
  );
}

// ---------- Suivi de publication (GitHub → Vercel → en ligne) ----------
function Tracker({ job, onClose }) {
  const steps = ["Enregistré sur GitHub", "Construction du site", "Mise en ligne", "En ligne ✓"];
  return (
    <div className={"ax-track" + (job.step >= 3 ? " done" : "") + (job.error ? " err" : "")} role="status">
      <div className="ax-track-h"><b>{job.error ? "Publication interrompue" : job.step >= 3 ? "Ton site est à jour" : "Publication en cours…"}</b><button onClick={onClose} aria-label="Fermer">×</button></div>
      <ol>{steps.map((s, i) => <li key={s} className={i < job.step ? "ok" : i === job.step ? "cur" : ""}><span>{i < job.step || job.step >= 3 ? "✓" : i + 1}</span>{s}</li>)}</ol>
      <p>{job.error || (job.step >= 3 ? "Les visiteurs voient déjà tes modifications." : job.slow ? "Ça prend un peu plus longtemps que d’habitude…" : "Environ 1 minute. Tu peux continuer à travailler.")}</p>
      {job.step >= 3 && <a href="/" target="_blank" rel="noopener"><FA name="external" /> Voir le site</a>}
    </div>
  );
}

// ---------- État technique : lecture / écriture GitHub (publication et avis en dépendent) ----------
function SiteHealth() {
  const [d, setD] = useState(null);
  useEffect(() => { api("check").then((r) => setD(r.ok ? r.data : { error: true })); }, []);
  if (!d) return <section className="adm-card ax-health"><FA name="spinner" spin /> Vérification de la connexion à GitHub…</section>;
  const rows = [
    ["Lecture du contenu (GitHub)", d.githubAccess, d.githubAccess ? "OK" : "Jeton GitHub invalide ou dépôt introuvable"],
    ["Écriture (publier, enregistrer les avis)", d.githubWrite, d.githubWrite ? "OK" : `Refusée${d.githubWriteStatus ? " (code " + d.githubWriteStatus + ")" : ""} : le jeton GitHub n’a pas le droit d’écrire`],
  ];
  const bad = d.error || !d.githubAccess || !d.githubWrite;
  return (
    <section className={"adm-card ax-health" + (bad ? " bad" : "")}>
      <h3><FA name={bad ? "alert" : "ok"} /> {bad ? "Action requise" : "Tout fonctionne"}</h3>
      {d.error ? <p>Diagnostic indisponible.</p> : <ul>{rows.map(([l, ok, t]) => <li key={l}><span className={ok ? "ok" : "ko"}><FA name={ok ? "ok" : "alert"} /></span><b>{l}</b><small>{t}</small></li>)}</ul>}
      {!d.error && !d.githubWrite && <p className="ax-health-fix">Sur GitHub → Settings → Developer settings → Fine-grained tokens : le jeton doit avoir accès au dépôt <b>portfolio-Amine</b> avec <b>Contents : Read and write</b>. Puis colle le nouveau jeton dans Vercel (GITHUB_TOKEN) et redéploie.</p>}
    </section>
  );
}

// ---------- Accueil du tableau de bord ----------
// Derniers avis des visiteurs (aperçu)
function LatestReviews({ go }) {
  const [list, setList] = useState(null);
  useEffect(() => { api("feedback").then((r) => setList(r.ok ? (r.data?.inbox?.entries || []).slice(0, 3) : [])); }, []);
  const label = { published: "Publié", pending: "En attente", hidden: "Masqué" };
  return (
    <section className="adm-card ap-panel">
      <header><h3><FA name="inbox" /> Derniers avis</h3><button className="ap-link" onClick={() => go("visitors")}>Tout voir</button></header>
      {list === null ? <p className="ap-muted"><FA name="spinner" spin /> Chargement…</p>
        : list.length === 0 ? <p className="ap-muted">Aucun avis pour l’instant. Ils apparaîtront ici dès qu’un visiteur en laissera un.</p>
        : <ul className="ap-reviews">{list.map((e) => (
          <li key={e.id}>
            <span className="ap-av">{e.name ? e.name[0].toUpperCase() : "?"}</span>
            <div><b>{e.name || "Visiteur"}</b><p>{e.message}</p></div>
            <span className={"ap-badge " + e.status}>{label[e.status]}</span>
          </li>
        ))}</ul>}
    </section>
  );
}

function Home({ data, go, lastPublish }) {
  const s = data.site;
  const stats = [
    ["Expériences", s.experience.length, "branch", "experience", "#3B82F6"], ["Projets", s.projects.length, "folder", "projects", "#F59E0B"],
    ["Certifications", s.certifications.length, "award", "certifications", "#10B981"], ["Photos", Object.keys(data.photos).length, "frame", "photos", "#EC4899"],
    ["Langues", s.languages.length, "globe", "languages", "#8B5CF6"], ["Témoignages", s.testimonials.length, "chat", "testimonials", "#06B6D4"],
  ];
  const actions = [["Mettre à jour le CV", "file", "cv"], ["Ajouter une photo", "camera", "photos"], ["Modérer les avis", "inbox", "visitors"], ["Modifier le profil", "user", "profile"]];
  const h = new Date().getHours(), hello = h >= 5 && h < 18 ? "Bonjour" : "Bonsoir";
  return (
    <div className="ap-home">
      <section className="ap-cover" style={{ backgroundImage: `url(${cover})` }}>
        <div className="ap-cover-in">
          <img src={portrait} alt="" />
          <div>
            <small>{new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</small>
            <h2>{hello}, {NAME}</h2>
            <p>Voici l’état de ton portfolio. Modifie une section puis appuie sur <b>Publier</b> : le site se met à jour en une minute.</p>
          </div>
        </div>
        <div className="ap-cover-pills">
          <span><i className="ap-dot" />Site en ligne</span>
          <span><FA name="lock" /> Session sécurisée</span>
          {lastPublish && <span><FA name="clock" /> Publié à {lastPublish}</span>}
          <a href="/" target="_blank" rel="noopener"><FA name="external" /> Voir le site</a>
        </div>
      </section>

      <div className="ap-kpis">
        {stats.map(([l, n, ic, id, col], i) => (
          <button key={id} className="ap-kpi" style={{ "--c": col, "--i": i }} onClick={() => go(id)}>
            <span className="ap-kpi-ico"><FA name={ic} /></span>
            <span className="ap-kpi-n">{n}</span>
            <span className="ap-kpi-l">{l}</span>
            <span className="ap-kpi-go"><FA name="edit" /></span>
          </button>
        ))}
      </div>

      <div className="ap-actions">
        {actions.map(([l, ic, id]) => <button key={l} onClick={() => go(id)}><span><FA name={ic} /></span>{l}</button>)}
      </div>

      <div className="ap-grid">
        <LatestReviews go={go} />
        <div className="ap-col">
          <SiteHealth />
          <section className="adm-card ap-panel">
            <header><h3><FA name="rocket" /> Publier en 3 étapes</h3></header>
            <ol className="ap-steps">
              <li><span>1</span><p>Modifie une section : le badge passe à « Non publié ».</p></li>
              <li><span>2</span><p>Appuie sur <b>Publier</b> en haut à droite.</p></li>
              <li><span>3</span><p>Le site est à jour en environ une minute.</p></li>
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}

// ---------- Sécurité : changement du mot de passe ----------
function strength(p) {
  let s = 0; if (p.length >= 12) s++; if (p.length >= 16) s++; if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++;
  return Math.min(4, s);
}
function Security({ needCode, flash, onTrack }) {
  const [f, setF] = useState({ current: "", next: "", again: "", code: "" }), [busy, setBusy] = useState(false), [show, setShow] = useState(false);
  const st = strength(f.next), labels = ["Trop faible", "Faible", "Correct", "Fort", "Excellent"];
  const set = (k) => (e) => setF({ ...f, [k]: k === "code" ? e.target.value.replace(/\D/g, "").slice(0, 6) : e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    if (f.next.length < 12) return flash("Le nouveau mot de passe doit faire au moins 12 caractères.", true);
    if (f.next !== f.again) return flash("Les deux nouveaux mots de passe sont différents.", true);
    setBusy(true);
    const r = await api("password", { method: "POST", body: { current: f.current, next: f.next, code: f.code } });
    setBusy(false);
    if (r.ok) { setF({ current: "", next: "", again: "", code: "" }); flash("Mot de passe changé. Utilise le nouveau dès ta prochaine connexion."); onTrack(r.data.commit); return; }
    flash(r.status === 401 ? "Ancien mot de passe ou code incorrect." : r.status === 429 ? "Trop de tentatives, réessaie plus tard." : r.data.error === "same" ? "Choisis un mot de passe différent de l’actuel." : "Échec du changement.", true);
  };
  return (
    <div className="ax-sec">
      <form className="adm-card ax-sec-card" onSubmit={submit}>
        <div className="ax-sec-h"><span className="ax-ico big"><FA name="key" /></span><div><h3>Changer le mot de passe</h3><p>Ton ancien mot de passe et le code à 6 chiffres sont demandés.</p></div></div>
        <label className="adm-field"><span>Mot de passe actuel</span><input type={show ? "text" : "password"} value={f.current} onChange={set("current")} autoComplete="current-password" required /></label>
        <label className="adm-field"><span>Nouveau mot de passe</span><input type={show ? "text" : "password"} value={f.next} onChange={set("next")} autoComplete="new-password" required minLength={12} /></label>
        <div className={"ax-meter s" + st}><i /><i /><i /><i /><small>{f.next ? labels[st] : "12 caractères minimum, mélange lettres, chiffres et symboles"}</small></div>
        <label className="adm-field"><span>Confirme le nouveau mot de passe</span><input type={show ? "text" : "password"} value={f.again} onChange={set("again")} autoComplete="new-password" required /></label>
        {needCode && <label className="adm-field"><span>Code à 6 chiffres</span><input inputMode="numeric" value={f.code} onChange={set("code")} autoComplete="one-time-code" required /></label>}
        <label className="adm-bool"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /><span className="ios-switch" aria-hidden="true" /><span>Afficher les mots de passe</span></label>
        <button className="ios-btn adm-primary" disabled={busy}>{busy ? "Enregistrement…" : "Changer le mot de passe"}</button>
      </form>
      <div className="adm-card ax-sec-card ax-sec-info">
        <h3>Protections actives</h3>
        <ul>
          <li><span><FA name="key" /></span>Mot de passe haché (scrypt), jamais stocké en clair</li>
          <li><span><FA name="phone" /></span>Double authentification par code à 6 chiffres</li>
          <li><span><FA name="cookie" /></span>Session signée, cookie sécurisé, expiration 2 h</li>
          <li><span><FA name="ban" /></span>Blocage après 5 essais ratés</li>
          <li><span><FA name="server" /></span>Requêtes externes refusées, données vérifiées</li>
          <li><span><FA name="incognito" /></span>Page invisible pour Google</li>
        </ul>
      </div>
    </div>
  );
}

// ---------- Tableau de bord ----------
const NAV = [{ id: "home", label: "Accueil", icon: "grid" }, { id: "visitors", label: "Avis visiteurs", icon: "inbox", note: "Avis laissés par les visiteurs sur la page « Avis ». Modifie, masque ou supprime-les, puis appuie sur Enregistrer." }, ...SECTIONS, { id: "security", label: "Sécurité", icon: "card" }];

const GROUPS = [
  ["Pilotage", ["home"]],
  ["Contenu du site", ["profile", "cv", "experience", "projects", "certifications", "education", "languages", "photos"]],
  ["Communauté", ["visitors", "testimonials"]],
  ["Compte", ["security"]],
];

export default function Admin() {
  const [state, setState] = useState("loading"); // loading | login | welcome | ready | goodbye | error
  const [needCode, setNeedCode] = useState(false);
  const [data, setData] = useState(null);
  const [orig, setOrig] = useState("");
  const [tab, setTab] = useState("home");
  const [open, setOpen] = useState(0);
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);
  const [job, setJob] = useState(null);
  const [lastPublish, setLastPublish] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    document.title = "Admin · Portfolio";
    const m = document.createElement("meta"); m.name = "robots"; m.content = "noindex, nofollow"; document.head.appendChild(m);
    check();
    return () => m.remove();
  }, []);
  const flash = (text, err) => { setMsg({ text, err }); setTimeout(() => setMsg(null), 5000); };
  async function check() {
    const r = await api("session");
    if (r.status === 503 || r.status === 404) { setState("error"); return; }
    setNeedCode(!!r.data.needCode);
    if (r.data.authenticated) { await load(); setState("ready"); } else setState("login");
  }
  async function load() {
    const r = await api("data");
    if (r.status === 401) { setState("login"); return false; }
    if (!r.ok) { setState("error"); return false; }
    setData(r.data); setOrig(JSON.stringify([r.data.site, r.data.photos]));
    return true;
  }
  const afterLogin = async () => { setNotice(""); const ok = await load(); if (ok) setState("welcome"); };
  const dirty = data && JSON.stringify([data.site, data.photos]) !== orig;

  // Déconnexion automatique après 30 minutes sans activité (le serveur applique la même règle).
  useEffect(() => {
    if (state !== "ready") return;
    let last = Date.now();
    const touch = () => { last = Date.now(); };
    const evs = ["pointerdown", "keydown", "scroll", "pointermove"];
    evs.forEach((e) => addEventListener(e, touch, { passive: true }));
    const id = setInterval(async () => {
      if (Date.now() - last < 30 * 60e3) return;
      clearInterval(id);
      await api("logout", { method: "POST" });
      setData(null); setTab("home");
      setNotice("Session fermée après 30 minutes d’inactivité. Reconnecte-toi.");
      setState("login");
    }, 30e3);
    return () => { clearInterval(id); evs.forEach((e) => removeEventListener(e, touch)); };
  }, [state]);
  useEffect(() => {
    const warn = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } };
    addEventListener("beforeunload", warn); return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Suit la mise en ligne : attend que la version déployée corresponde au commit publié.
  async function track(commit) {
    setJob({ step: 1, commit });
    const t0 = Date.now();
    for (;;) {
      await sleep(5000);
      const r = await api("version");
      const elapsed = Date.now() - t0;
      if (r.ok && r.data.commit && commit && r.data.commit === commit) { setJob({ step: 3, commit }); setLastPublish(new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })); return; }
      if (r.ok && !r.data.commit && elapsed > 75000) { setJob({ step: 3, commit }); return; } // version non exposée : on estime
      if (elapsed > 30000) setJob((j) => ({ ...j, step: 2, slow: elapsed > 150000 }));
      if (elapsed > 300000) { setJob((j) => ({ ...j, error: "La mise en ligne n’a pas été confirmée. Vérifie l’onglet Deployments de Vercel." })); return; }
    }
  }
  const save = async () => {
    setSaving(true);
    const r = await api("save", { method: "POST", body: { site: data.site, photos: data.photos, siteSha: data.siteSha, photosSha: data.photosSha } });
    setSaving(false);
    if (r.ok) { await load(); track(r.data.commit); return; }
    if (r.status === 409) return flash("Le contenu a changé entre-temps. Recharge la page puis refais tes modifications.", true);
    if (r.status === 401) { setNotice("Session expirée, reconnecte-toi."); setState("login"); return; }
    flash(r.data.detail ? `Refusé : ${r.data.detail}` : "Échec de la publication.", true);
  };
  const logout = async () => { await api("logout", { method: "POST" }); setState("goodbye"); };

  if (state === "loading") return <div className="ax-stage"><Backdrop /><div className="adm-spin" aria-label="Chargement" /></div>;
  if (state === "error") return <div className="ax-stage"><Backdrop /><div className="ax-card"><h1>Espace admin</h1><p className="ax-sub">Indisponible pour le moment (configuration ou service).</p><a className="ax-go" href="/">Retour au site</a></div></div>;
  if (state === "login") return <Login needCode={needCode} onDone={afterLogin} notice={notice} />;
  if (state === "goodbye") return <Cinematic kind="goodbye" onEnd={() => { setData(null); setTab("home"); setState("login"); }} />;

  const sec = NAV.find((s) => s.id === tab);
  const site = data.site;
  const setSite = (s) => setData({ ...data, site: s });
  const list = sec.kind === "list" ? site[sec.id] : null;
  const setItem = (i, item) => { const l = [...list]; l[i] = item; setSite({ ...site, [sec.id]: l }); };
  const move = (i, d) => { const l = [...list]; const j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; setSite({ ...site, [sec.id]: l }); setOpen(j); };
  const go = (id) => { setTab(id); setOpen(0); };

  return (
    <>
      <div className={"adm ax-dash" + (state === "welcome" ? " behind" : "")}>
        <aside className="adm-side">
          <div className="ap-brand"><span className="ap-logo">A</span><span><b>Portfolio</b><small>Administration</small></span></div>
          <nav className="ap-nav">{GROUPS.map(([g, ids]) => (
            <div key={g} className="ap-group">
              <p className="ap-group-t">{g}</p>
              {ids.map((id) => NAV.find((x) => x.id === id)).filter(Boolean).map((s) => (
                <button key={s.id} className={tab === s.id ? "on" : ""} onClick={() => go(s.id)} aria-current={tab === s.id ? "page" : undefined}>
                  <span className="ax-ico"><FA name={s.icon} /></span><span className="ap-nav-l">{s.label}</span>
                  {s.kind === "list" && <small>{site[s.id].length}</small>}
                  {s.kind === "photos" && <small>{Object.keys(data.photos).length}</small>}
                </button>
              ))}
            </div>
          ))}</nav>
          <div className="ap-user">
            <img src={portrait} alt="" />
            <span><b>{NAME}</b><small><i className="ap-dot" />Session active</small></span>
            <a href="/" target="_blank" rel="noopener" aria-label="Voir le site" title="Voir le site"><FA name="external" /></a>
            <button onClick={logout} aria-label="Se déconnecter" title="Se déconnecter"><FA name="logout" /></button>
          </div>
        </aside>
        <main className="adm-main" key={tab}>
          <header className="adm-top">
            <div className="ap-title"><small>Administration <FA name="chevron" className="ap-crumb" /> {GROUPS.find(([, ids]) => ids.includes(sec.id))?.[0] || "Pilotage"}</small><h1><span className="ax-ico"><FA name={sec.icon} /></span>{sec.label}</h1></div>
            {tab !== "visitors" && tab !== "cv" && <>
              <span className={"adm-status" + (dirty ? " dirty" : "")}>{dirty ? <><FA name="alert" /> Non publié</> : <><FA name="ok" /> À jour</>}</span>
              <button className={"ios-btn adm-primary ax-publish" + (dirty ? " pulse" : "")} onClick={save} disabled={!dirty || saving}>{saving ? <><FA name="spinner" spin /> Envoi…</> : <><FA name="upload" /> Publier</>}</button>
            </>}
          </header>
          {sec.note && <p className="adm-note">{sec.note}</p>}

          {tab === "home" && <Home data={data} go={go} lastPublish={lastPublish} />}
          {tab === "security" && <Security needCode={needCode} flash={flash} onTrack={() => {}} />}
          {tab === "visitors" && <VisitorReviews flash={flash} />}

          {sec.kind === "object" && (
            <div className="adm-card adm-grid2 ax-in">
              {sec.fields.map((def) => {
                const root = def[0].startsWith("$"), key = root ? def[0].slice(1) : def[0];
                const value = root ? site[key] : site.profile[key];
                return <Field key={def[0]} def={def} value={value} onChange={(v) => setSite(root ? { ...site, [key]: v } : { ...site, profile: { ...site.profile, [key]: v } })} />;
              })}
            </div>
          )}

          {sec.kind === "list" && (
            <>
              {list.map((item, i) => (
                <div key={i} className={"adm-card adm-item ax-in" + (open === i ? " open" : "")} style={{ "--i": i }}>
                  <button className="adm-item-h" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
                    <span className="adm-n">{i + 1}</span><b>{label18(sec.title(item))}</b><span className="adm-chev"><FA name="chevron" /></span>
                  </button>
                  {open === i && (
                    <div className="adm-item-b">
                      <div className="adm-grid2">{sec.fields.map((def) => <Field key={def[0]} def={def} value={item[def[0]]} onChange={(v) => { const n = { ...item }; if (v === undefined) delete n[def[0]]; else n[def[0]] = v; setItem(i, n); }} />)}</div>
                      <div className="adm-row-btns">
                        <button className="ios-btn adm-ghost" onClick={() => move(i, -1)} disabled={i === 0}><FA name="up" /> Monter</button>
                        <button className="ios-btn adm-ghost" onClick={() => move(i, 1)} disabled={i === list.length - 1}><FA name="down" /> Descendre</button>
                        <button className="ios-btn adm-danger" onClick={() => { setSite({ ...site, [sec.id]: list.filter((_, k) => k !== i) }); setOpen(-1); }}><FA name="trash" /> Supprimer</button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
              <button className="adm-add" onClick={() => { setSite({ ...site, [sec.id]: [...list, structuredClone(sec.blank)] }); setOpen(list.length); }}><FA name="plus" /> Ajouter</button>
            </>
          )}

          {sec.kind === "cv" && <CvManager cv={data.cv} flash={flash} onPublished={track} reload={load} />}
          {sec.kind === "photos" && <Photos photos={data.photos} setPhotos={(p) => setData({ ...data, photos: p })} files={data.files} flash={flash} reload={async () => { await load(); }} onPublished={track} />}
        </main>
        {msg && <div className={"adm-toast" + (msg.err ? " err" : "")} role="status">{msg.text}</div>}
        {job && <Tracker job={job} onClose={() => setJob(null)} />}
      </div>
      {state === "welcome" && <Cinematic kind="welcome" onEnd={() => setState("ready")} />}
    </>
  );
}
