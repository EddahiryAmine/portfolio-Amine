import { useEffect, useRef, useState } from "react";
import Icon from "../components/Icons.jsx";
import LangSwitch from "../components/LangSwitch.jsx";
import Reveal from "../components/Reveal.jsx";
import ThemeToggle from "../components/ThemeToggle.jsx";
import { ReviewCard } from "../sections/Testimonials.jsx";
import { PROFILE } from "../data/content.js";
import { addFeedback, useReviews } from "../hooks/useFeedback.js";
import { useT } from "../i18n/lang.jsx";

// Passe à true pour ouvrir la page (mur des avis + formulaire). En attendant : page « en construction ».
export const FEEDBACK_READY = true;

const RELATIONS = ["visitor", "recruiter", "colleague", "manager", "mentor", "classmate", "client", "other"];
const EMPTY = { name: "", role: "", relation: "visitor", rating: 5, message: "" };
const back = () => { location.hash = ""; setTimeout(() => document.getElementById("recos")?.scrollIntoView({ block: "start" }), 80); };

// Page « Avis » (#avis) : mur des avis + formulaire ouvert à tous. Les avis sont enregistrés par /api/feedback et modérables dans /admin.
export default function Feedback({ theme, onTheme }) {
  const { t } = useT();
  const [f, setF] = useState(EMPTY);
  const [err, setErr] = useState({});
  const [state, setState] = useState(""); // "", "sending", "sent", "mail"
  const [trap, setTrap] = useState("");
  const [hover, setHover] = useState(0);
  const started = useRef(Date.now());
  const { reviews } = useReviews();
  useEffect(() => { scrollTo(0, 0); }, []);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErr({ ...err, [k]: "" }); };

  const submit = async (e) => {
    e.preventDefault();
    const x = {};
    if (f.message.trim().length < 10) x.message = "errMsg";
    else if (/(https?:\/\/|www\.)/i.test(f.message + f.name + f.role)) x.message = "errLink";
    setErr(x);
    if (Object.keys(x).length) return;
    setState("sending");
    try {
      const r = await fetch("/api/feedback", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...f, website: trap, t: Date.now() - started.current }), signal: AbortSignal.timeout(15000) });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { setState(d.status === "published" ? "sent" : "pending"); addFeedback(d.item); setF(EMPTY); started.current = Date.now(); return; }
      setState("");
      setErr({ message: r.status === 429 ? "errRate" : d.error === "link" ? "errLink" : d.error === "fast" ? "errFast" : d.error === "short" ? "errMsg" : "errDown" });
    } catch { setState(""); setErr({ message: "errDown" }); }
  };
  const msgErr = { errMsg: t("fb.errMsg"), errLink: t("fb.errLink"), errFast: t("fb.errFast"), errDown: t("fb.errDown"), errRate: t("contact.errRate") };

  if (!FEEDBACK_READY) {
    return (
      <main className="fbp">
        <header className="cs-bar">
          <button className="cs-back" onClick={back}><Icon name="arrow" size={16} /><span>Portfolio</span></button>
          <div className="cs-bar-r"><LangSwitch /><ThemeToggle theme={theme} onToggle={onTheme} /></div>
        </header>
        <section className="wip wrap">
          <div className="wip-art" aria-hidden="true">
            <span className="wip-ring" /><span className="wip-ring r2" />
            <span className="wip-ico">🚧</span>
          </div>
          <span className="h2-pill wip-pill"><i />{t("fb.wipPill")}</span>
          <h1>{t("fb.wipT1")} <em>{t("fb.wipT2")}</em></h1>
          <p className="cs-sum">{t("fb.wip")}</p>
          <div className="wip-bar" aria-hidden="true"><i /></div>
          <div className="wip-ctas">
            <button className="ios-btn wip-primary" onClick={back}><Icon name="arrow" size={15} />{t("fb.wipBack")}</button>
            <a className="ios-btn wip-ghost" href={PROFILE.linkedin} target="_blank" rel="noopener noreferrer"><Icon name="linkedin" size={15} />{t("fb.wipLinkedin")}</a>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="fbp">
      <header className="cs-bar">
        <button className="cs-back" onClick={back}><Icon name="arrow" size={16} /><span>Portfolio</span></button>
        <div className="cs-bar-r"><LangSwitch /><ThemeToggle theme={theme} onToggle={onTheme} /></div>
      </header>

      <section className="fb-hero wrap">
        <p className="cs-kick">{t("fb.kicker")}</p>
        <h1>{t("fb.title1")} <em>{t("fb.title2")}</em></h1>
        <p className="cs-sum">{t("fb.lead")}</p>
      </section>

      <section className="wrap fb-wall">
        {reviews.length > 0
          ? <div className="fb-grid">{reviews.map((q, i) => <Reveal key={(q.id || q.name) + i} delay={(i % 3) * 0.08}><ReviewCard q={q} /></Reveal>)}</div>
          : (
            <div className="fb-empty">
              <div className="fb-ghosts" aria-hidden="true"><span /><span /><span /></div>
              <b>{t("fb.emptyT")}</b><small>{t("fb.empty")}</small>
            </div>
          )}
      </section>

      <section className="wrap fb-form-wrap" id="laisser-un-avis">
        <Reveal className="fb-card">
          {state === "sent" || state === "pending" ? (
            <div className="fb-done">
              <span className="cf-check" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" /><path d="M15 27l7 7 15-16" /></svg></span>
              <h2>{t("fb.thanks")}</h2>
              <p>{state === "sent" ? t("fb.sent") : t("fb.pending")}</p>
              <button className="ios-btn primary" onClick={() => setState("")}>{t("fb.again")}</button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <h2>{t("fb.formT")}</h2>
              <p className="fb-hint">{t("fb.formHint")}</p>
              <div className="fb-stars" role="radiogroup" aria-label={t("fb.rating")} onPointerLeave={() => setHover(0)}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button type="button" key={n} role="radio" aria-checked={f.rating === n} aria-label={`${n}/5`} className={(hover || f.rating) >= n ? "on" : ""}
                    onPointerEnter={() => setHover(n)} onClick={() => setF({ ...f, rating: n })}>★</button>
                ))}
                <small>{t("fb.stars")[(hover || f.rating) - 1]}</small>
              </div>
              <div className="fb-rel" role="radiogroup" aria-label={t("fb.relation")}>
                {RELATIONS.map((r) => <button type="button" key={r} role="radio" aria-checked={f.relation === r} className={f.relation === r ? "on" : ""} onClick={() => setF({ ...f, relation: r })}>{t("fb.rel." + r)}</button>)}
              </div>
              <div className="fb-row">
                <label className="ios-field"><span>{t("fb.name")}</span><input value={f.name} onChange={set("name")} maxLength={60} autoComplete="name" placeholder={t("fb.namePh")} /></label>
                <label className="ios-field"><span>{t("fb.role")}</span><input value={f.role} onChange={set("role")} maxLength={80} placeholder={t("fb.rolePh")} /></label>
              </div>
              <label className={"ios-field" + (err.message ? " bad" : "")}><span>{t("fb.message")}</span>
                <textarea value={f.message} onChange={set("message")} rows={5} maxLength={800} placeholder={t("fb.messagePh")} />
                {err.message && <em>{msgErr[err.message]}</em>}
                <small className="fb-count">{f.message.length} / 800</small>
              </label>
              <input className="cf-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e) => setTrap(e.target.value)} name="website" />
              <button type="submit" className="ios-btn fb-send" disabled={state === "sending"}><Icon name="send" size={16} />{state === "sending" ? t("contact.sending") : t("fb.send")}</button>
              <p className="fb-privacy">{t("fb.privacy")}</p>
            </form>
          )}
        </Reveal>
      </section>
    </main>
  );
}
