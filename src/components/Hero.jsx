import { lazy, Suspense, useEffect, useRef, useState } from "react";
import Icon from "./Icons.jsx";
import Rise from "./Rise.jsx";
import { COMPANY, PROFILE, ROLE } from "../data/content.js";
import { useT } from "../i18n/lang.jsx";
import { reducedMotion } from "../hooks/useReducedMotion.js";
import { unlockAudio } from "../lib/audioUnlock.js";
import portrait from "../assets/amine.webp";
import capLogo from "../assets/logos/capgemini.png";
import backdropImg from "../assets/photos/md/marina-tour-hassan.webp";

// Story « Découvrir Amine » : chargée seulement au clic, elle n’alourdit pas la page d’accueil.
const Wrapped = lazy(() => import("./Wrapped.jsx"));
const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
// Arrière-plan du portrait : une de mes photos, floutée comme en mode portrait
const BACKDROP = backdropImg;

const COPY = {
  fr: {
    role: `${ROLE} chez ${COMPANY}, à Casablanca`,
    text: "Je conçois des API .NET fiables chez Capgemini. Le reste du temps, je photographie ma ville : les marinas, les rues, la lumière du soir.",
    story: "Découvrir Amine", storySub: "Mon parcours en 1 minute", projects: "Voir mes projets", contact: "Me contacter",
    f1: "API REST en .NET (C#)", f2: "Oracle Certified Professional, Java SE 17", f3: "3 études de cas détaillées", vf: "Photo de profil d’Amine dans un viseur d’appareil photo",
  },
  en: {
    role: `${ROLE} at ${COMPANY}, in Casablanca`,
    text: "I build reliable .NET APIs at Capgemini. The rest of the time, I photograph my city: marinas, streets, evening light.",
    story: "Discover Amine", storySub: "My story in 1 minute", projects: "See my projects", contact: "Contact me",
    f1: ".NET (C#) REST APIs", f2: "Oracle Certified Professional, Java SE 17", f3: "3 detailed case studies", vf: "Amine’s portrait inside a camera viewfinder",
  },
};

// Hero : nom en grand, une phrase simple, et le portrait vu à travers un viseur d'appareil photo
// qui fait la mise au point à l'arrivée (le seul moment animé de la page d'accueil).
export default function Hero({ ready, onSwitch }) {
  const { lang } = useT();
  const c = COPY[lang] || COPY.fr;
  const [story, setStory] = useState(false);
  const vf = useRef(null);

  // Une fois la page au calme, on précharge la story pour qu’elle s’ouvre instantanément.
  useEffect(() => {
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 2500));
    const id = idle(() => import("./Wrapped.jsx"));
    return () => (window.cancelIdleCallback ? cancelIdleCallback(id) : clearTimeout(id));
  }, []);

  // Léger relief du viseur qui suit la souris
  const move = (e) => {
    if (reducedMotion() || e.pointerType === "touch" || !vf.current) return;
    const r = vf.current.getBoundingClientRect();
    vf.current.style.setProperty("--rx", (((e.clientY - r.top) / r.height - 0.5) * -6).toFixed(2) + "deg");
    vf.current.style.setProperty("--ry", (((e.clientX - r.left) / r.width - 0.5) * 8).toFixed(2) + "deg");
  };
  const reset = () => { vf.current?.style.setProperty("--rx", "0deg"); vf.current?.style.setProperty("--ry", "0deg"); };

  return (
    <header className={"hero hv" + (ready ? " go" : "")} onPointerMove={move} onPointerLeave={reset}>
      <div className="hv-text">
        <Rise delay={0.3}><p className="hv-role"><span className="hv-live" />{c.role}</p></Rise>
        <h1 className="hv-name" aria-label={PROFILE.name}>
          {PROFILE.name.split(" ").map((w, k) => <span key={k} className="hv-word" style={{ "--k": k }}><span>{w}</span></span>)}
        </h1>
        <Rise delay={0.75}><p className="hv-lede">{c.text}</p></Rise>
        <Rise delay={0.85}>
          <div className="hv-ctas">
            <button className="hv-story" onClick={() => { unlockAudio(); setStory(true); }} onPointerEnter={() => import("./Wrapped.jsx")}>
              <span className="hv-story-play"><Icon name="play" size={14} /></span>
              <span><b>{c.story}</b><small>{c.storySub}</small></span>
            </button>
            <button className="ios-btn primary" onClick={() => go("projets")}>{c.projects}</button>
            <button className="ios-btn glass" onClick={() => go("contact")}><Icon name="mail" size={15} />{c.contact}</button>
          </div>
        </Rise>
        <Rise delay={0.95}>
          <ul className="hv-facts">
            <li><img src={capLogo} alt="" /><span>{c.f1}</span></li>
            <li><span className="hv-oracle" aria-hidden="true">O</span><span>{c.f2}</span></li>
            <li><button onClick={() => go("projets")}><Icon name="github" size={16} /><span>{c.f3}</span></button></li>
          </ul>
        </Rise>
      </div>

      <figure className="hv-vf" ref={vf} aria-label={c.vf}>
        <div className="hv-photo">
          {BACKDROP && <span className="hv-bokeh" style={{ backgroundImage: `url(${BACKDROP})` }} aria-hidden="true" />}
          <img className="hv-me" src={portrait} alt="" fetchpriority="high" />
        </div>
        <div className="hv-ui" aria-hidden="true">
          <i className="hv-c tl" /><i className="hv-c tr" /><i className="hv-c bl" /><i className="hv-c br" />
          <span className="hv-grid" />
          <span className="hv-af" />
          <span className="hv-top"><b className="hv-rec" />AF-S<span className="hv-bat"><i /></span></span>
          <span className="hv-bottom"><span>f/1.8</span><span>1/125</span><span>ISO 200</span><span className="hv-ok">●</span></span>
        </div>
        <span className="hv-flash" aria-hidden="true" />
      </figure>

      <button className="h2-scroll" onClick={() => go("about")} aria-label={lang === "en" ? "Scroll down" : "Défiler vers le bas"}><span /></button>
      {story && <Suspense fallback={null}><Wrapped onClose={() => setStory(false)} onSwitch={onSwitch} /></Suspense>}
    </header>
  );
}
