import { useEffect, useRef, useState } from "react";
import Icon from "./Icons.jsx";
import TechLogo from "./TechLogo.jsx";
import { CERT_TOTAL, COMPANY, EDUCATION, EXPERIENCE, LANGUAGES, PROFILE, PROJECTS, ROLE, SPOTIFY } from "../data/content.js";
import { TECH, LVL_LABEL } from "../data/tech.js";
import { PHOTOS } from "../data/photos.js";
import { useT } from "../i18n/lang.jsx";
import portrait from "../assets/amine.webp";
import capgemini from "../assets/logos/capgemini.png";
import eqdom from "../assets/logos/eqdom.png";
import cvPdf from "../assets/CV_Amine_Eddahiry.pdf";
import "../styles/wrapped.css";

// « Découvrir Amine » : récit plein écran façon story (barres de progression, appui à gauche/droite,
// flèches du clavier, Espace = pause, maintien = pause, Échap = fermer). Tout vient des vraies données du site.
const SLIDE_MS = 5600;
const LOGOS = { capgemini, eqdom };
const L = {
  fr: {
    start: "Appuie pour commencer", intro: "Découvrir", today: "Aujourd’hui, je suis", at: "chez", path: "Mon parcours", pathSub: "en {n} étapes",
    numbers: "En chiffres", projects: "projets", certs: "certifications", techs: "technologies", langs: "langues",
    top: "Mon top 5", topSub: "technologies que j’utilise le plus", school: "Côté études", photo: "Quand je ne code pas…", photoSub: "je photographie la ville",
    photoN: "{n} photos dans ma galerie", song: "Ma chanson en boucle", end: "Et maintenant ?", projectsBtn: "Voir mes projets", cv: "Télécharger le CV",
    review: "Laisser un avis", perso: "Côté perso", contact: "Me contacter", replay: "Revoir", close: "Fermer", prev: "Précédent", next: "Suivant", pause: "Pause", play: "Lecture",
  },
  en: {
    start: "Tap to start", intro: "Discover", today: "Today, I’m a", at: "at", path: "My journey", pathSub: "in {n} steps",
    numbers: "By the numbers", projects: "projects", certs: "certifications", techs: "technologies", langs: "languages",
    top: "My top 5", topSub: "technologies I use the most", school: "Education", photo: "When I’m not coding…", photoSub: "I photograph the city",
    photoN: "{n} photos in my gallery", song: "My song on repeat", end: "What’s next?", projectsBtn: "See my projects", cv: "Download my CV",
    review: "Leave a review", perso: "Personal side", contact: "Contact me", replay: "Replay", close: "Close", prev: "Previous", next: "Next", pause: "Pause", play: "Play",
  },
};
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);

// Nombre qui défile jusqu'à sa valeur
function Count({ to, run }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!run) return;
    let raf; const t0 = performance.now();
    const tick = (t) => { const p = Math.min(1, (t - t0) / 1300); setN(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, to]);
  return <>{n}</>;
}

export default function Wrapped({ onClose, onSwitch }) {
  const { p, lang } = useT();
  const s = L[lang] || L.fr;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const hold = useRef(null), root = useRef(null);

  const steps = [...EXPERIENCE].reverse();
  const top = [...TECH].sort((a, b) => b.lvl - a.lvl).slice(0, 5);
  const shots = PHOTOS.slice(0, 7);
  const first = PROFILE.name.split(" ")[0];

  const slides = [
    { k: "intro", bg: "c1", body: () => (
      <>
        <div className="wr-ring"><img src={portrait} alt="" /></div>
        <p className="wr-kick">{s.intro}</p>
        <h2 className="wr-giant">{[...first].map((ch, k) => <span key={k} style={{ "--k": k }}>{ch}</span>)}</h2>
        <p className="wr-hint"><Icon name="play" size={14} /> {s.start}</p>
      </>
    ) },
    { k: "today", bg: "c2", body: () => (
      <>
        <p className="wr-kick">{s.today}</p>
        <h2 className="wr-big">{ROLE}</h2>
        <p className="wr-at">{s.at}</p>
        <div className="wr-logo"><img src={capgemini} alt={COMPANY} /></div>
        <p className="wr-sub"><Icon name="globe" size={14} /> {PROFILE.city}</p>
      </>
    ) },
    { k: "path", bg: "c3", body: () => (
      <>
        <p className="wr-kick">{s.path}</p>
        <h2 className="wr-mid">{fill(s.pathSub, { n: steps.length })}</h2>
        <ol className="wr-steps">
          {steps.map((e, k) => (
            <li key={k} style={{ "--k": k }}>
              <span className="wr-step-logo">{e.logo && LOGOS[e.logo] ? <img src={LOGOS[e.logo]} alt="" /> : <b style={{ background: e.mono?.bg }}>{e.mono?.text || e.company[0]}</b>}</span>
              <span><b>{p(e.title)}</b><small>{e.company} · {p(e.date)}</small></span>
            </li>
          ))}
        </ol>
      </>
    ) },
    { k: "numbers", bg: "c4", body: (on) => (
      <>
        <p className="wr-kick">{s.numbers}</p>
        <div className="wr-nums">
          {[[PROJECTS.length, s.projects], [CERT_TOTAL, s.certs], [TECH.length, s.techs], [LANGUAGES.length, s.langs]].map(([n, l], k) => (
            <div key={l} style={{ "--k": k }}><b><Count to={n} run={on} /></b><small>{l}</small></div>
          ))}
        </div>
      </>
    ) },
    { k: "top", bg: "c5", body: () => (
      <>
        <p className="wr-kick">{s.top}</p>
        <h2 className="wr-mid">{s.topSub}</h2>
        <ol className="wr-top">
          {top.map((t, k) => (
            <li key={t.name} style={{ "--k": k }}><span className="wr-rank">{k + 1}</span><TechLogo tech={t} size={30} /><b>{t.name}</b><small>{(LVL_LABEL[lang] || LVL_LABEL.fr)[t.lvl]}</small></li>
          ))}
        </ol>
      </>
    ) },
    { k: "school", bg: "c6", body: () => (
      <>
        <p className="wr-kick">{s.school}</p>
        <div className="wr-edu">
          {EDUCATION.map((e, k) => (
            <div key={k} style={{ "--k": k }}><small>{e.years}</small><b>{p(e.title)}</b><span>{e.place}</span></div>
          ))}
        </div>
      </>
    ) },
    { k: "photo", bg: "c7", body: () => (
      <>
        <div className="wr-collage" aria-hidden="true">
          {shots.map((ph, k) => <img key={ph.key} src={ph.thumb} alt="" style={{ "--k": k }} />)}
        </div>
        <div className="wr-photo-txt">
          <p className="wr-kick">{s.photo}</p>
          <h2 className="wr-mid">{s.photoSub}</h2>
          <p className="wr-sub"><Icon name="frame" size={14} /> {fill(s.photoN, { n: PHOTOS.length })}</p>
        </div>
      </>
    ) },
    { k: "song", bg: "c8", body: () => (
      <>
        <p className="wr-kick">{s.song}</p>
        <div className="wr-vinyl" aria-hidden="true"><span /></div>
        <h2 className="wr-big">{SPOTIFY.title}</h2>
        <p className="wr-sub">{SPOTIFY.artist}</p>
        <span className="wr-eq" aria-hidden="true"><i /><i /><i /><i /><i /></span>
      </>
    ) },
    { k: "end", bg: "c9", auto: false, body: () => (
      <>
        <div className="wr-ring small"><img src={portrait} alt="" /></div>
        <h2 className="wr-big">{s.end}</h2>
        <div className="wr-ctas">
          <button onClick={() => { onClose(); setTimeout(() => document.getElementById("projets")?.scrollIntoView({ behavior: "smooth" }), 80); }}><Icon name="folder" size={16} />{s.projectsBtn}</button>
          <a href={cvPdf} download="CV_Amine_Eddahiry.pdf"><Icon name="download" size={16} />{s.cv}</a>
          <button onClick={() => { onClose(); location.hash = "avis"; }}><Icon name="chat" size={16} />{s.review}</button>
          <button onClick={() => { onClose(); onSwitch?.(); }}><Icon name="frame" size={16} />{s.perso}</button>
          <button onClick={() => { onClose(); setTimeout(() => document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" }), 80); }}><Icon name="mail" size={16} />{s.contact}</button>
        </div>
        <button className="wr-replay" onClick={() => setI(0)}><Icon name="refresh" size={14} /> {s.replay}</button>
      </>
    ) },
  ];
  const n = slides.length, cur = slides[i];
  const next = () => setI((v) => (v < n - 1 ? v + 1 : v));
  const prev = () => setI((v) => Math.max(0, v - 1));

  // Avance automatique
  useEffect(() => {
    if (paused || cur.auto === false) return;
    const t = setTimeout(next, SLIDE_MS);
    return () => clearTimeout(t);
  }, [i, paused]);
  // Clavier, défilement de la page bloqué, focus
  useEffect(() => {
    const key = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
      if (e.key === " ") { e.preventDefault(); setPaused((v) => !v); }
    };
    addEventListener("keydown", key);
    const o = document.body.style.overflow; document.body.style.overflow = "hidden";
    root.current?.focus();
    return () => { removeEventListener("keydown", key); document.body.style.overflow = o; };
  }, []);

  // Appui : à gauche = précédent, à droite = suivant ; appui long = pause
  const down = () => { hold.current = setTimeout(() => { hold.current = "held"; setPaused(true); }, 260); };
  const up = (e) => {
    if (hold.current === "held") { hold.current = null; setPaused(false); return; }
    clearTimeout(hold.current); hold.current = null;
    if (e.target.closest("a, button")) return;
    const r = e.currentTarget.getBoundingClientRect();
    (e.clientX - r.left < r.width * 0.3 ? prev : next)();
  };

  return (
    <div className={"wr " + cur.bg} role="dialog" aria-modal="true" aria-label={`${s.intro} ${first}`} ref={root} tabIndex={-1}>
      <div className="wr-shapes" aria-hidden="true"><i /><i /><i /></div>
      <div className="wr-bars">
        {slides.map((x, k) => (
          <span key={x.k} className={k < i ? "done" : k === i ? "cur" + (paused ? " paused" : "") : ""}>
            <i key={k === i ? "c" + i : "n"} style={k === i ? { animationDuration: (cur.auto === false ? 1 : SLIDE_MS) + "ms" } : undefined} />
          </span>
        ))}
      </div>
      <div className="wr-top">
        <span className="wr-me"><img src={portrait} alt="" />{PROFILE.name}</span>
        <button onClick={() => setPaused(!paused)} aria-label={paused ? s.play : s.pause}><Icon name={paused ? "play" : "pause"} size={16} /></button>
        <button onClick={onClose} aria-label={s.close}><Icon name="close" size={20} /></button>
      </div>
      <div className="wr-stage" onPointerDown={down} onPointerUp={up} onPointerLeave={() => { if (hold.current === "held") setPaused(false); clearTimeout(hold.current); hold.current = null; }}>
        <section className={"wr-slide s-" + cur.k} key={cur.k}>{cur.body(true)}</section>
      </div>
      <button className="wr-nav l" onClick={prev} aria-label={s.prev} disabled={i === 0}>‹</button>
      <button className="wr-nav r" onClick={next} aria-label={s.next} disabled={i === n - 1}>›</button>
    </div>
  );
}
