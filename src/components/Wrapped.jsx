import { useEffect, useRef, useState } from "react";
import Icon from "./Icons.jsx";
import TechLogo from "./TechLogo.jsx";
import { CERT_TOTAL, COMPANY, EDUCATION, EXPERIENCE, LANGUAGES, PROFILE, PROJECTS, ROLE, SPOTIFY } from "../data/content.js";
import { TECH, LVL_LABEL } from "../data/tech.js";
import { PHOTOS, TAG_LABELS } from "../data/photos.js";
import { useT } from "../i18n/lang.jsx";
import portrait from "../assets/amine.webp";
import capgemini from "../assets/logos/capgemini.png";
import eqdom from "../assets/logos/eqdom.png";
import { cvName, cvOf } from "../lib/cv.js";
import { createStoryAudio } from "../lib/storyAudio.js";
import CAPTIONS from "../assets/story/captions.json";
import "../styles/wrapped.css";

// Voix de la story (une par diapositive et par langue) : fichiers chargés seulement à l'ouverture.
const VOICE = Object.fromEntries(Object.entries(import.meta.glob("../assets/story/*.mp3", { eager: true, query: "?url", import: "default" }))
  .map(([p, u]) => [p.split("/").pop().replace(/\.mp3$/, ""), u]));
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } return null; };

// « Découvrir Amine » : récit plein écran façon Wrapped.
// Compte à rebours, vagues de couleur qui partent du doigt, mots géants qui défilent, photos en rafale.
// Appui gauche/droite, flèches, Espace = pause, appui long = pause, Échap = fermer. Tout vient des vraies données.
const SLIDE_MS = 6000;
const LOGOS = { capgemini, eqdom };
const COLORS = { c1: "#3D1BC4", c2: "#C6F432", c3: "#FF5A1F", c4: "#0B1F4D", c5: "#FF3D8B", c6: "#0F7B6C", c7: "#111014", c8: "#0E3B2E", c9: "#1B1340", c10: "#E3A04A" };
const L = {
  fr: {
    ready: "Prêt ?", intro: "Découvrir", today: "Aujourd’hui, je suis", at: "chez", path: "Mon parcours", steps: "{n} étapes",
    certs: "certifications", certsSub: "dont Oracle Certified Professional, Java SE 17", numbers: "Et aussi", projects: "projets", techs: "technologies", langs: "langues",
    top: "Mon top 5", topSub: "technologies que j’utilise le plus", school: "Côté études", photo: "Quand je ne code pas…", photoSub: "je photographie la ville",
    photoN: "{n} photos dans ma galerie", song: "Ma chanson en boucle", end: "Et maintenant ?", projectsBtn: "Voir mes projets", cv: "Télécharger le CV",
    review: "Laisser un avis", perso: "Côté perso", contact: "Me contacter", replay: "Revoir", close: "Fermer", prev: "Précédent", next: "Suivant", pause: "Pause", play: "Lecture", soundOn: "Couper le son", soundOff: "Activer le son", cc: "Sous-titres",
    pIntro: "Le côté perso de", pCount: "photos", pCountSub: "prises dans les rues, les marinas et les couchers de soleil", pSeries: "Mes séries préférées",
    pFav: "Ma lumière préférée", pFavSub: "{n} photos dans cette série", pGallery: "Voir la galerie", pPro: "Retour au côté pro", insta: "Instagram",
  },
  en: {
    ready: "Ready?", intro: "Discover", today: "Today, I’m a", at: "at", path: "My journey", steps: "{n} steps",
    certs: "certifications", certsSub: "including Oracle Certified Professional, Java SE 17", numbers: "Also", projects: "projects", techs: "technologies", langs: "languages",
    top: "My top 5", topSub: "technologies I use the most", school: "Education", photo: "When I’m not coding…", photoSub: "I photograph the city",
    photoN: "{n} photos in my gallery", song: "My song on repeat", end: "What’s next?", projectsBtn: "See my projects", cv: "Download my CV",
    review: "Leave a review", perso: "Personal side", contact: "Contact me", replay: "Replay", close: "Close", prev: "Previous", next: "Next", pause: "Pause", play: "Play", soundOn: "Mute", soundOff: "Unmute", cc: "Subtitles",
    pIntro: "The personal side of", pCount: "photos", pCountSub: "taken in streets, marinas and sunsets", pSeries: "My favorite series",
    pFav: "My favorite light", pFavSub: "{n} photos in this series", pGallery: "See the gallery", pPro: "Back to the pro side", insta: "Instagram",
  },
};
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);
const reduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function Count({ to, ms = 1400 }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf; const t0 = performance.now() + 350;
    const tick = (t) => { const p = Math.max(0, Math.min(1, (t - t0) / ms)); setN(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{n}</>;
}

// Photos de la rafale : préchargées dès l'ouverture de la story, pour qu'aucune image n'arrive en retard.
const ready = new Set();
const preload = (list) => list.forEach((ph) => { if (ready.has(ph.md)) return; const im = new Image(); im.onload = () => ready.add(ph.md); im.src = ph.md; });

// Rafale de photos plein écran (seules les photos déjà chargées s'affichent), puis elles se posent en collage
function Flash({ photos, settleAfter = 2400 }) {
  const [k, setK] = useState(0), [settled, setSettled] = useState(reduced());
  useEffect(() => {
    if (settled) return;
    const id = setInterval(() => setK((v) => {
      for (let j = 1; j <= photos.length; j++) { const n = (v + j) % photos.length; if (ready.has(photos[n].md)) return n; }
      return v;
    }), 260);
    const t = setTimeout(() => { setSettled(true); clearInterval(id); }, settleAfter);
    return () => { clearInterval(id); clearTimeout(t); };
  }, []);
  const ph = photos[k];
  return (
    <div className={"wr-flash" + (settled ? " settled" : "")} aria-hidden="true">
      {!settled && <div className="wr-flash-full" style={{ backgroundImage: `url(${ready.has(ph.md) ? ph.md : ph.thumb})` }} key={k} />}
      <div className="wr-collage">{photos.slice(0, 6).map((p2) => <img key={p2.key} src={p2.thumb} alt="" style={{ "--k": photos.indexOf(p2) }} />)}</div>
    </div>
  );
}

export default function Wrapped({ onClose, onSwitch, mode = "pro" }) {
  const { p, lang } = useT();
  const s = L[lang] || L.fr;
  const [count, setCount] = useState(reduced() ? 0 : 3); // compte à rebours 3, 2, 1
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(null); // couleur de fond affichée (en retard sur la vague)
  const [flood, setFlood] = useState(null); // { color, x, y, id }
  const [paused, setPaused] = useState(false);
  const [sound, setSound] = useState(store("wr-sound") !== "off");
  const [cc, setCc] = useState(store("wr-cc") === "on");
  const [voiceMs, setVoiceMs] = useState(0);
  const audio = useRef(null);
  const hold = useRef(null), root = useRef(null), origin = useRef(null);

  const first = PROFILE.name.split(" ")[0];
  const FLASH_PRO = PHOTOS.slice(0, 10), FLASH_PERSO = PHOTOS.slice(0, 14);
  useEffect(() => { preload(mode === "perso" ? FLASH_PERSO : FLASH_PRO); }, []);
  const steps = [...EXPERIENCE].reverse();
  const top = [...TECH].sort((a, b) => b.lvl - a.lvl).slice(0, 5);
  const tagCount = Object.keys(TAG_LABELS).map((k) => [k, PHOTOS.filter((ph) => ph.tags.includes(k))]).filter(([, l]) => l.length).sort((a, b) => b[1].length - a[1].length);
  const fav = tagCount[0];
  const goto = (id) => { onClose(); setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }), 80); };

  const cover = (kick) => (
    <div className="wr-cover">
      <p className="wr-kick">{kick}</p>
      <h2 className="wr-name" aria-label={PROFILE.name}>{[...PROFILE.name].map((ch, k) => <span key={k} style={{ "--k": k }}>{ch === " " ? " " : ch}</span>)}</h2>
      <img className="wr-portrait" src={portrait} alt="" />
    </div>
  );
  const song = { k: "song", bg: "c8", word: "♫ ♫ ♫", body: () => (
    <>
      <p className="wr-kick">{s.song}</p>
      <div className="wr-vinyl" aria-hidden="true"><span /></div>
      <h2 className="wr-big">{SPOTIFY.title}</h2>
      <p className="wr-sub">{SPOTIFY.artist}</p>
      <span className="wr-eq" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></span>
    </>
  ) };

  const PRO = [
    { k: "intro", bg: "c1", word: first.toUpperCase(), full: true, body: () => cover(s.intro) },
    { k: "today", bg: "c2", word: ".NET  C#  API", body: () => (
      <>
        <p className="wr-kick">{s.today}</p>
        <h2 className="wr-huge">{ROLE}</h2>
        <p className="wr-at">{s.at}</p>
        <div className="wr-logo"><img src={capgemini} alt={COMPANY} /></div>
        <p className="wr-sub"><Icon name="globe" size={14} /> {PROFILE.city}</p>
      </>
    ) },
    { k: "path", bg: "c3", word: lang === "en" ? "JOURNEY" : "PARCOURS", body: () => (
      <>
        <p className="wr-kick">{s.path}</p>
        <h2 className="wr-mid">{fill(s.steps, { n: steps.length })}</h2>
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
    { k: "certs", bg: "c4", word: "ORACLE  JAVA  CERTIFIED", body: () => (
      <div className="wr-stat">
        <b className="wr-stat-n"><Count to={CERT_TOTAL} /></b>
        <h2 className="wr-mid">{s.certs}</h2>
        <p className="wr-sub">{s.certsSub}</p>
      </div>
    ) },
    { k: "numbers", bg: "c5", word: lang === "en" ? "NUMBERS" : "CHIFFRES", body: () => (
      <>
        <p className="wr-kick">{s.numbers}</p>
        <div className="wr-nums">
          {[[PROJECTS.length, s.projects], [TECH.length, s.techs], [LANGUAGES.length, s.langs]].map(([n, l], k) => (
            <div key={l} style={{ "--k": k }}><b><Count to={n} ms={1100 + k * 300} /></b><small>{l}</small></div>
          ))}
        </div>
      </>
    ) },
    { k: "top", bg: "c6", word: "TOP 5", body: () => (
      <>
        <p className="wr-kick">{s.top}</p>
        <h2 className="wr-mid">{s.topSub}</h2>
        <ol className="wr-toplist">
          {top.map((t, k) => (
            <li key={t.name} style={{ "--k": k }}><span className="wr-rank">{k + 1}</span><TechLogo tech={t} size={30} /><b>{t.name}</b><small>{(LVL_LABEL[lang] || LVL_LABEL.fr)[t.lvl]}</small></li>
          ))}
        </ol>
      </>
    ) },
    { k: "school", bg: "c9", word: "EMSI  MIAGE", body: () => (
      <>
        <p className="wr-kick">{s.school}</p>
        <div className="wr-edu">{EDUCATION.map((e, k) => <div key={k} style={{ "--k": k }}><small>{e.years}</small><b>{p(e.title)}</b><span>{e.place}</span></div>)}</div>
      </>
    ) },
    { k: "photo", bg: "c7", word: "PHOTO", ms: 7000, full: true, body: () => (
      <>
        <Flash photos={FLASH_PRO} />
        <div className="wr-photo-txt">
          <p className="wr-kick">{s.photo}</p>
          <h2 className="wr-mid">{s.photoSub}</h2>
          <p className="wr-sub"><Icon name="frame" size={14} /> {fill(s.photoN, { n: PHOTOS.length })}</p>
        </div>
      </>
    ) },
    song,
    { k: "end", bg: "c1", word: lang === "en" ? "THANK YOU" : "MERCI", auto: false, body: () => (
      <>
        <div className="wr-confetti" aria-hidden="true">{Array.from({ length: 28 }, (_, k) => <i key={k} style={{ "--x": (k * 37) % 100 + "%", "--d": (k % 7) * 0.09 + "s", "--r": (k * 53) % 360 + "deg", "--c": ["#C6F432", "#FF3D8B", "#4DE1FF", "#FFE14D", "#fff"][k % 5] }} />)}</div>
        <img className="wr-mini-portrait" src={portrait} alt="" />
        <h2 className="wr-huge">{s.end}</h2>
        <div className="wr-ctas">
          <button onClick={() => goto("projets")}><Icon name="folder" size={16} />{s.projectsBtn}</button>
          <a href={cvOf(document.documentElement.lang).pdf} download={cvName(document.documentElement.lang)}><Icon name="download" size={16} />{s.cv}</a>
          <button onClick={() => { onClose(); location.hash = "avis"; }}><Icon name="chat" size={16} />{s.review}</button>
          <button onClick={() => { onClose(); onSwitch?.(); }}><Icon name="frame" size={16} />{s.perso}</button>
          <button onClick={() => goto("contact")}><Icon name="mail" size={16} />{s.contact}</button>
        </div>
        <button className="wr-replay" onClick={() => change(0)}><Icon name="refresh" size={14} /> {s.replay}</button>
      </>
    ) },
  ];

  const PERSO = [
    { k: "intro", bg: "c7", word: "PHOTO  PHOTO", full: true, body: () => cover(s.pIntro) },
    { k: "pcount", bg: "c10", word: "RUES  MARINAS  SUNSETS", body: () => (
      <div className="wr-stat"><b className="wr-stat-n"><Count to={PHOTOS.length} /></b><h2 className="wr-mid">{s.pCount}</h2><p className="wr-sub">{s.pCountSub}</p></div>
    ) },
    { k: "flash", bg: "c7", word: "CLIC  CLIC  CLIC", ms: 7000, full: true, body: () => <><Flash photos={FLASH_PERSO} settleAfter={3600} /><div className="wr-photo-txt"><p className="wr-kick">{s.photo}</p><h2 className="wr-mid">{s.photoSub}</h2></div></> },
    { k: "series", bg: "c5", word: lang === "en" ? "SERIES" : "SÉRIES", body: () => (
      <>
        <p className="wr-kick">{s.pSeries}</p>
        <ol className="wr-toplist">
          {tagCount.slice(0, 5).map(([t, list], k) => (
            <li key={t} style={{ "--k": k }}><span className="wr-rank">{k + 1}</span><img className="wr-series-img" src={list[0].thumb} alt="" /><b>{p(TAG_LABELS[t])}</b><small>{list.length}</small></li>
          ))}
        </ol>
      </>
    ) },
    fav && { k: "fav", bg: "c3", word: p(TAG_LABELS[fav[0]]).toUpperCase(), full: true, body: () => (
      <div className="wr-fav" style={{ backgroundImage: `url(${fav[1][0].md})` }}>
        <div><p className="wr-kick">{s.pFav}</p><h2 className="wr-huge">{p(TAG_LABELS[fav[0]])}</h2><p className="wr-sub">{fill(s.pFavSub, { n: fav[1].length })}</p></div>
      </div>
    ) },
    song,
    { k: "end", bg: "c9", word: lang === "en" ? "THANK YOU" : "MERCI", auto: false, body: () => (
      <>
        <img className="wr-mini-portrait" src={portrait} alt="" />
        <h2 className="wr-huge">{s.end}</h2>
        <div className="wr-ctas">
          <button onClick={() => { onClose(); setTimeout(() => document.querySelector(".pw")?.scrollIntoView({ behavior: "smooth" }), 80); }}><Icon name="grid" size={16} />{s.pGallery}</button>
          <a href={PROFILE.instagram} target="_blank" rel="noopener noreferrer"><Icon name="insta" size={16} />{s.insta}</a>
          <button onClick={() => { onClose(); onSwitch?.(); }}><Icon name="swap" size={16} />{s.pPro}</button>
        </div>
        <button className="wr-replay" onClick={() => change(0)}><Icon name="refresh" size={14} /> {s.replay}</button>
      </>
    ) },
  ].filter(Boolean);

  const slides = mode === "perso" ? PERSO : PRO;
  const n = slides.length, cur = slides[i];
  const bg = COLORS[shown || slides[0].bg];

  // Changement de diapositive : une vague de la nouvelle couleur part du point touché
  function change(to) {
    if (to < 0 || to >= n || to === i) return;
    const o = origin.current || { x: innerWidth / 2, y: innerHeight / 2 };
    origin.current = null;
    setFlood({ color: COLORS[slides[to].bg], x: o.x, y: o.y, id: Date.now() });
    audio.current?.whoosh();
    setVoiceMs(0);
    setI(to);
  }
  const next = () => change(i + 1), prev = () => change(i - 1);

  useEffect(() => {
    if (!flood) return;
    const t = setTimeout(() => { setShown(slides[i].bg); setFlood(null); }, reduced() ? 0 : 750);
    return () => clearTimeout(t);
  }, [flood]);
  // Son : moteur créé à l'ouverture, voix préchargées, tout s'arrête à la fermeture
  useEffect(() => {
    const a = createStoryAudio();
    audio.current = a;
    if (!a) return;
    a.setMuted(store("wr-sound") === "off");
    slides.forEach((x) => a.load(VOICE[`${mode}-${x.k}-${lang}`]));
    return () => { a.stop(); audio.current = null; };
  }, []);
  // Voix de la diapositive affichée ; la durée de la diapositive s'adapte à la voix
  useEffect(() => {
    if (count > 0 || !audio.current) return;
    let live = true;
    audio.current.voice(VOICE[`${mode}-${cur.k}-${lang}`]).then((d) => { if (live && d) setVoiceMs(Math.round(d * 1000)); });
    return () => { live = false; };
  }, [i, count]);
  useEffect(() => { if (!audio.current) return; paused ? audio.current.pause() : audio.current.resume(); }, [paused]);
  const toggleSound = () => { audio.current?.resume(); const v = !sound; setSound(v); store("wr-sound", v ? "on" : "off"); audio.current?.setMuted(!v); };
  const toggleCc = () => { const v = !cc; setCc(v); store("wr-cc", v ? "on" : "off"); };
  const caption = (CAPTIONS[lang] || CAPTIONS.fr)[`${mode}-${cur.k}`];
  const slideMs = Math.max(cur.ms || SLIDE_MS, voiceMs ? voiceMs + 1500 : 0);

  // Compte à rebours (bips), puis la musique démarre
  useEffect(() => {
    if (count <= 0) { audio.current?.startMusic(); return; }
    audio.current?.blip(count === 1);
    const t = setTimeout(() => setCount((c) => c - 1), 750);
    return () => clearTimeout(t);
  }, [count]);
  // Avance automatique
  useEffect(() => {
    if (count > 0 || paused || cur.auto === false) return;
    const t = setTimeout(next, slideMs);
    return () => clearTimeout(t);
  }, [i, paused, count, slideMs]);
  // Clavier, défilement bloqué
  useEffect(() => {
    const key = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") document.querySelector(".wr-nav.r")?.click();
      if (e.key === "ArrowLeft") document.querySelector(".wr-nav.l")?.click();
      if (e.key === " ") { e.preventDefault(); setPaused((v) => !v); }
    };
    addEventListener("keydown", key);
    const o = document.body.style.overflow; document.body.style.overflow = "hidden";
    root.current?.focus();
    return () => { removeEventListener("keydown", key); document.body.style.overflow = o; };
  }, []);

  const down = () => { hold.current = setTimeout(() => { hold.current = "held"; setPaused(true); }, 260); };
  const up = (e) => {
    if (hold.current === "held") { hold.current = null; setPaused(false); return; }
    clearTimeout(hold.current); hold.current = null;
    if (!paused) audio.current?.resume(); // un appui débloque le son si le navigateur l’avait bloqué
    if (e.target.closest("a, button")) return;
    origin.current = { x: e.clientX, y: e.clientY };
    const r = e.currentTarget.getBoundingClientRect();
    (e.clientX - r.left < r.width * 0.3 ? prev : next)();
  };

  if (count > 0) {
    return (
      <div className="wr wr-count" role="dialog" aria-modal="true" ref={root} tabIndex={-1} onClick={() => setCount(0)}>
        <p>{s.ready}</p>
        <b key={count}>{count}</b>
        <button className="wr-skip" onClick={(e) => { e.stopPropagation(); setCount(0); }}>›</button>
      </div>
    );
  }

  return (
    <div className="wr" style={{ "--bg": bg }} data-c={shown || slides[0].bg} role="dialog" aria-modal="true" aria-label={`${s.intro} ${first}`} ref={root} tabIndex={-1}>
      <div className="wr-card">
        <div className="wr-marquee" aria-hidden="true" key={"m" + i}><span>{Array.from({ length: 6 }, () => cur.word).join("  ·  ")}</span></div>
        {flood && <div className="wr-flood" key={flood.id} style={{ background: flood.color, "--fx": flood.x + "px", "--fy": flood.y + "px" }} />}
        <div className="wr-bars">
          {slides.map((x, k) => (
            <span key={x.k} className={k < i ? "done" : k === i ? "cur" + (paused ? " paused" : "") : ""}>
              <i key={k === i ? "c" + i : "n"} style={k === i ? { animationDuration: (cur.auto === false ? 1 : slideMs) + "ms" } : undefined} />
            </span>
          ))}
        </div>
        <div className="wr-top">
          <span className="wr-me"><img src={portrait} alt="" />{PROFILE.name}</span>
          <button onClick={toggleCc} className={"wr-cc" + (cc ? " on" : "")} aria-label={s.cc} aria-pressed={cc}>CC</button>
          <button onClick={toggleSound} aria-label={sound ? s.soundOn : s.soundOff}><Icon name={sound ? "volume" : "mute"} size={17} /></button>
          <button onClick={() => setPaused(!paused)} aria-label={paused ? s.play : s.pause}><Icon name={paused ? "play" : "pause"} size={16} /></button>
          <button onClick={onClose} aria-label={s.close}><Icon name="close" size={20} /></button>
        </div>
        <div className="wr-stage" data-c={cur.bg} onPointerDown={down} onPointerUp={up}
          onPointerLeave={() => { if (hold.current === "held") setPaused(false); clearTimeout(hold.current); hold.current = null; }}>
          <section className={"wr-slide s-" + cur.k + (cur.full ? " full" : "")} key={cur.k + i}>{cur.body()}</section>
        </div>
        {(cc || !sound) && caption && <p className="wr-caption" key={"cap" + i} aria-live="polite">{caption}</p>}
      </div>
      <button className="wr-nav l" onClick={(e) => { origin.current = { x: e.clientX || innerWidth / 2, y: e.clientY || innerHeight / 2 }; prev(); }} aria-label={s.prev} disabled={i === 0}>‹</button>
      <button className="wr-nav r" onClick={(e) => { origin.current = { x: e.clientX || innerWidth / 2, y: e.clientY || innerHeight / 2 }; next(); }} aria-label={s.next} disabled={i === n - 1}>›</button>
    </div>
  );
}
