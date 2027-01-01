import { lazy, Suspense, useEffect, useRef, useState } from "react";
import Clock from "./Clock.jsx";
import Icon from "./Icons.jsx";
import SITE from "../data/site.json";
import { useT } from "../i18n/lang.jsx";
import { reducedMotion } from "../hooks/useReducedMotion.js";
import { unlockAudio } from "../lib/audioUnlock.js";
import { downloadCv } from "../lib/cv.js";
import portrait from "../assets/amine.webp";
import backdrop from "../assets/bg/hero-backdrop.webp";

// Story « Découvrir Amine » : chargée seulement au clic (préchargée quand le navigateur est libre).
const Wrapped = lazy(() => import("./Wrapped.jsx"));
const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

const COPY = {
  fr: {
    status: `${SITE.role} chez ${SITE.company}`,
    text: "Je conçois des API .NET fiables chez Capgemini. Le reste du temps, je photographie Casablanca et sa lumière du soir.",
    story: "Découvrir Amine", storySub: "Mon parcours en 1 minute", projects: "Voir mes projets", cv: "Mon CV",
    f1: "Ingénieur informatique depuis 2026", f2: "Oracle Certified Professional", f3: "Heure locale", alt: "Portrait d’Amine Eddahiry en costume",
  },
  en: {
    status: `${SITE.role} at ${SITE.company}`,
    text: "I build reliable .NET APIs at Capgemini. The rest of the time, I photograph Casablanca and its evening light.",
    story: "Discover Amine", storySub: "My story in 1 minute", projects: "See my projects", cv: "My resume",
    f1: "Software Engineer since 2026", f2: "Oracle Certified Professional", f3: "Local time", alt: "Portrait of Amine Eddahiry in a suit",
  },
};

// Hero « couverture » : le nom en très grand, le portrait détouré posé devant, une lumière chaude derrière.
export default function Hero({ ready, onSwitch }) {
  const { lang, p } = useT();
  const c = COPY[lang] || COPY.fr;
  const [story, setStory] = useState(false);
  const root = useRef(null);
  const [first, last] = SITE.profile.name.split(" ");

  // Précharge la story quand la page est au calme, pour une ouverture instantanée.
  useEffect(() => {
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 2500));
    const id = idle(() => import("./Wrapped.jsx"));
    return () => (window.cancelIdleCallback ? cancelIdleCallback(id) : clearTimeout(id));
  }, []);

  // Défilement : le nom remonte et s’efface, le portrait recule légèrement.
  useEffect(() => {
    if (reducedMotion()) return;
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = root.current; if (!el) return;
        const k = Math.min(1, Math.max(0, scrollY / (el.offsetHeight || innerHeight)));
        el.style.setProperty("--sp", k.toFixed(3));
      });
    };
    addEventListener("scroll", on, { passive: true });
    return () => { removeEventListener("scroll", on); cancelAnimationFrame(raf); };
  }, []);

  // Relief : le nom, le portrait et la lumière bougent à des profondeurs différentes.
  const move = (e) => {
    if (reducedMotion() || e.pointerType === "touch") return;
    const el = root.current, r = el.getBoundingClientRect();
    el.style.setProperty("--mx", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    el.style.setProperty("--my", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  };
  const reset = () => { root.current?.style.setProperty("--mx", 0); root.current?.style.setProperty("--my", 0); };

  let k = 0;
  const letters = (w) => [...w].map((ch) => <span key={k} style={{ "--k": k++ }}>{ch}</span>);
  return (
    <header className={"hx" + (ready ? " go" : "")} ref={root} onPointerMove={move} onPointerLeave={reset}>
      <div className="hx-bg" aria-hidden="true">
        <span className="hx-photo" style={{ backgroundImage: `url(${backdrop})` }} />
        <span className="hx-spot" />
        <span className="hx-grain" />
      </div>

      <h1 className="hx-name" aria-label={SITE.profile.name}>
        <span className="hx-l hx-l1" aria-hidden="true">{letters(first)}</span>
        <span className="hx-l hx-l2" aria-hidden="true">{letters(last)}</span>
      </h1>

      <img className="hx-me" src={portrait} alt={c.alt} width="636" height="795" fetchpriority="high" decoding="async" />

      <div className="hx-ui">
        <p className="hx-status"><i aria-hidden="true" />{c.status}</p>

        <div className="hx-foot">
          <div className="hx-intro">
            <p className="hx-head">{p(SITE.headline)}</p>
            <p className="hx-lede">{c.text}</p>
            <div className="hx-ctas">
              <button className="hx-story" onClick={() => { unlockAudio(); setStory(true); }} onPointerEnter={() => import("./Wrapped.jsx")}>
                <span className="hx-play" aria-hidden="true"><Icon name="play" size={13} /></span>
                <span><b>{c.story}</b><small>{c.storySub}</small></span>
              </button>
              <button className="hx-btn solid" onClick={() => go("projets")}>{c.projects}<Icon name="arrow" size={15} /></button>
              <button className="hx-btn ghost" onClick={() => downloadCv(lang)}><Icon name="download" size={15} />{c.cv}</button>
            </div>
          </div>

          <ul className="hx-facts">
            <li><b>{SITE.company}</b><span>{c.f1}</span></li>
            <li><b>Java SE 17</b><span>{c.f2}</span></li>
            <li><b>Casablanca <Clock /></b><span>{c.f3}</span></li>
          </ul>
        </div>
      </div>

      {story && <Suspense fallback={null}><Wrapped onClose={() => setStory(false)} onSwitch={onSwitch} /></Suspense>}
    </header>
  );
}
