import { useRef, useState } from "react";
import Icon from "../components/Icons.jsx";
import Reveal from "../components/Reveal.jsx";
import SplitTitle from "../components/SplitTitle.jsx";
import { addFeedback, useReviews } from "../hooks/useFeedback.js";
import { useT } from "../i18n/lang.jsx";

// Couleur d'avatar stable, tirée du nom
const hue = (s) => [...(s || "?")].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
const ago = (d, lang) => {
  if (!d) return "";
  const days = Math.round((Date.now() - Date.parse(d)) / 864e5);
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
  return days < 1 ? rtf.format(0, "day") : days < 30 ? rtf.format(-days, "day") : new Date(d).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "short", year: "numeric" });
};
const COPY = {
  fr: { avg: "{a} sur 5, d’après {n} avis", one: "1 avis", empty: "Le mur est encore vide. Le premier mot sera peut-être le tien.", all: "Voir tous les avis",
    write: "Laisse un mot", writeSub: "Un avis sur le portfolio, une remarque, un encouragement : il s’affiche ici.", ph: "Écris ton message…", name: "Ton prénom (facultatif)",
    send: "Publier", sending: "Envoi…", done: "Merci ! Ton mot est en ligne.", pending: "Merci ! Il sera visible après validation.", more: "Ajouter ton poste, ta relation…" },
  en: { avg: "{a} out of 5, from {n} reviews", one: "1 review", empty: "The wall is still empty. The first word might be yours.", all: "See all reviews",
    write: "Leave a note", writeSub: "A review of the portfolio, a remark, some encouragement: it shows up here.", ph: "Write your message…", name: "Your first name (optional)",
    send: "Post", sending: "Sending…", done: "Thanks! Your note is live.", pending: "Thanks! It will appear once approved.", more: "Add your role, relationship…" },
};

// Une carte d'avis en bulle (réutilisée sur la page #avis)
export function ReviewCard({ q }) {
  const { t, p, lang } = useT();
  const name = q.name || t("fb.anon");
  const initials = q.name ? q.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase() : "?";
  const r = q.rating || 5;
  return (
    <figure className="rv-card rv2" style={{ "--h": hue(q.name) }}>
      <blockquote>{p(q.quote)}</blockquote>
      <figcaption>
        <span className="rv-av" aria-hidden="true">{initials}</span>
        <span className="rv-who"><b>{name}</b><small>{[p(q.role), q.relation && q.relation !== "visitor" && t("fb.rel." + q.relation)].filter(Boolean).join(", ")}</small></span>
        <span className="rv-meta"><span className="rv-stars" aria-label={`${r}/5`}>{"★".repeat(r)}<i>{"★".repeat(5 - r)}</i></span><small>{ago(q.date, lang)}</small></span>
        {q.linkedin && <a href={q.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><Icon name="linkedin" size={16} /></a>}
      </figcaption>
    </figure>
  );
}

// Petit formulaire directement sur l'accueil
function QuickNote({ c }) {
  const { t } = useT();
  const [msg, setMsg] = useState(""), [name, setName] = useState(""), [rating, setRating] = useState(5), [hover, setHover] = useState(0);
  const [state, setState] = useState(""), [err, setErr] = useState(""), [trap, setTrap] = useState("");
  const started = useRef(Date.now());
  const submit = async (e) => {
    e.preventDefault();
    if (msg.trim().length < 10) return setErr(t("fb.errMsg"));
    if (/(https?:\/\/|www\.)/i.test(msg + name)) return setErr(t("fb.errLink"));
    setErr(""); setState("sending");
    try {
      const r = await fetch("/api/feedback", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, role: "", relation: "visitor", rating, message: msg, website: trap, t: Date.now() - started.current }), signal: AbortSignal.timeout(15000) });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { setState(d.status === "published" ? "done" : "pending"); addFeedback(d.item); setMsg(""); setName(""); started.current = Date.now(); return; }
      setState(""); setErr(r.status === 429 ? t("contact.errRate") : d.error === "link" ? t("fb.errLink") : d.error === "fast" ? t("fb.errFast") : d.error === "short" ? t("fb.errMsg") : t("fb.errDown"));
    } catch { setState(""); setErr(t("fb.errDown")); }
  };
  if (state === "done" || state === "pending") {
    return (
      <div className="qn qn-done">
        <span className="cf-check" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" /><path d="M15 27l7 7 15-16" /></svg></span>
        <p>{state === "done" ? c.done : c.pending}</p>
        <button className="ios-btn glass" onClick={() => setState("")}>{t("fb.again")}</button>
      </div>
    );
  }
  return (
    <form className="qn" onSubmit={submit} noValidate>
      <h3>{c.write}</h3>
      <p className="qn-sub">{c.writeSub}</p>
      <div className="qn-stars" role="radiogroup" aria-label={t("fb.rating")} onPointerLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} role="radio" aria-checked={rating === n} aria-label={`${n}/5`} className={(hover || rating) >= n ? "on" : ""} onPointerEnter={() => setHover(n)} onClick={() => setRating(n)}>★</button>)}
      </div>
      <textarea value={msg} onChange={(e) => { setMsg(e.target.value); setErr(""); }} rows={4} maxLength={800} placeholder={c.ph} aria-label={c.ph} />
      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder={c.name} aria-label={c.name} autoComplete="given-name" />
      <input className="cf-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e) => setTrap(e.target.value)} name="website" />
      {err && <p className="qn-err" role="alert">{err}</p>}
      <div className="qn-row">
        <a href="#avis" className="qn-more">{c.more}</a>
        <button className="ios-btn primary" disabled={state === "sending"}><Icon name="send" size={15} />{state === "sending" ? c.sending : c.send}</button>
      </div>
      <p className="qn-privacy">{t("fb.privacy")}</p>
    </form>
  );
}

// Section d'accueil : le mur des avis + « Laisse un mot »
export default function Testimonials() {
  const { t, lang } = useT();
  const c = COPY[lang] || COPY.fr;
  const { reviews } = useReviews();
  const n = reviews.length;
  const avg = n ? (reviews.reduce((s, q) => s + (q.rating || 5), 0) / n).toLocaleString(lang === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: 1 }) : null;
  const shown = reviews.slice(0, 6);
  return (
    <section className="rv-sec" id="recos">
      <div className="wrap">
        <div className="rv-head">
          <SplitTitle>{t("reco.title")}</SplitTitle>
          {n > 0 && <p className="rv-avg"><span className="rv-stars">★★★★★</span>{n === 1 ? c.one : c.avg.replace("{a}", avg).replace("{n}", n)}</p>}
        </div>
        <div className="rv-layout">
          <Reveal className="rv-compose"><QuickNote c={c} /></Reveal>
          <div className="rv-wall">
            {n === 0 && <p className="rv-empty">{c.empty}</p>}
            {shown.map((q, i) => <Reveal key={(q.id || q.name) + i} delay={(i % 2) * 0.06}><ReviewCard q={q} /></Reveal>)}
            {n > 0 && <a className="rv-all" href="#avis">{c.all}<Icon name="arrow" size={15} /></a>}
          </div>
        </div>
      </div>
    </section>
  );
}
