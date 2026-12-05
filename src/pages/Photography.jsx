import { lazy, Suspense, useEffect, useRef, useState } from "react";
import Icon from "../components/Icons.jsx";
import ColorArt from "../components/ColorArt.jsx";
import Exhibition from "../components/Exhibition.jsx";
import LangSwitch from "../components/LangSwitch.jsx";
import Lightbox from "../components/Lightbox.jsx";
import Marquee from "../components/Marquee.jsx";
import ModeSwitch from "../components/ModeSwitch.jsx";
import SpotifyEmbed from "../components/SpotifyEmbed.jsx";
import PhotoWall from "../components/PhotoWall.jsx";
import { PHOTOS } from "../data/photos.js";
import { PROFILE, SPOTIFY } from "../data/content.js";
import { useT } from "../i18n/lang.jsx";
import { unlockAudio } from "../lib/audioUnlock.js";
import me1 from "../assets/perso-1.webp";
import me2 from "../assets/perso-2.webp";
import me3 from "../assets/perso-3.webp";

// Story « côté perso » (chargée au calme, ouverte au clic)
const Wrapped = lazy(() => import("../components/Wrapped.jsx"));

export default function Photography({ onSwitch }) {
  const { t, lang } = useT();
  const TITLE = lang === "en" ? "Photography" : "Photographie";
  const [lb, setLb] = useState(null); // { list, i }
  const [story, setStory] = useState(false);
  useEffect(() => { const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 2500)); idle(() => import("../components/Wrapped.jsx")); }, []);
  const root = useRef(null);
  const track = (e) => { root.current.style.setProperty("--mx", e.clientX + "px"); root.current.style.setProperty("--my", e.clientY + "px"); };
  const toSound = () => {
    document.getElementById("bande-son")?.scrollIntoView({ behavior: "smooth", block: "center" });
    document.querySelector("#bande-son .sp-facade")?.click(); // démarre la chanson
  };

  return (
    <div className="perso" ref={root} onPointerMove={track}>
      <div className="spot" /><div className="grain" />
      <button className="island" onClick={toSound} aria-label={t("perso.soundA", { x: SPOTIFY.title })}>
        <span className="iv" /><span className="it">{SPOTIFY.title}</span><span className="ieq" aria-hidden="true"><i /><i /><i /><i /></span>
      </button>

      <div className="pbar">
        <a className="lg" href="#" onClick={(e) => { e.preventDefault(); onSwitch(e); }}>Amine</a>
        <div className="pbar-r">
          <LangSwitch />
          <ModeSwitch perso onSwitch={onSwitch} />
        </div>
      </div>

      <section className="phero wrap">
        <p className="code">{"// perso.jsx"}</p>
        <h1 aria-label={TITLE} key={TITLE}>{[...TITLE].map((ch, i) => <span key={i} style={{ "--i": i }} aria-hidden="true">{ch}</span>)}</h1>
        <div className="phero-grid">
          <div>
            <button className="wr-launch perso-launch" onClick={() => { unlockAudio(); setStory(true); }}>
              <span className="wr-launch-av"><img src={me1} alt="" /></span>
              <span className="wr-launch-t"><b>{lang === "en" ? "My photo story" : "Ma story photo"}</b><small>{lang === "en" ? "The city through my lens, in 1 minute" : "La ville à travers mon objectif, en 1 minute"}</small></span>
              <span className="wr-launch-play"><Icon name="play" size={13} /></span>
            </button>
            <p className="lede">{t("perso.lede")}</p>
            <div className="sound" id="bande-son">
              <small>{t("perso.sound")}</small>
              <SpotifyEmbed height={152} />
            </div>
            <a className="insta" href={PROFILE.instagram} target="_blank" rel="noopener noreferrer">
              <span className="ring"><Icon name="insta" size={22} /></span>
              <span><b>{PROFILE.handle}</b><small>{t("perso.insta")}</small></span>
              <Icon name="arrow" size={18} />
            </a>
          </div>
          <div className="stack">
            <div className="s1">
              <img src={me1} alt={t("perso.alt1")} />
              <span className="focus" aria-hidden="true" />
            </div>
            <img className="s2" src={me2} alt={t("perso.alt2")} loading="lazy" />
            <img className="s3" src={me3} alt={t("perso.alt3")} loading="lazy" />
          </div>
        </div>
      </section>

      <Marquee key={lang} className="pm" speed={0.6} text={t("perso.marquee")} />
      <Marquee className="film" speed={0.9} dir={-1}>
        <span className="strip">{PHOTOS.slice(0, 16).map((ph) => <img key={ph.key} src={ph.thumb} alt="" loading="lazy" />)}</span>
      </Marquee>

      <PhotoWall photos={PHOTOS} onOpen={(list, i) => setLb({ list, i })}
        renderExpo={(list) => <Exhibition key={list.length + (list[0]?.key || "")} photos={list} onOpen={(i) => setLb({ list, i })} />} />

      <ColorArt photos={PHOTOS} onOpen={(i) => setLb({ list: PHOTOS, i })} />

      <footer className="pfoot">
        <span>Amine Eddahiry · Casablanca · <a href={PROFILE.instagram} target="_blank" rel="noopener noreferrer">{PROFILE.handle}</a></span>
        <button onClick={onSwitch}>{t("perso.back")}</button>
      </footer>

      {story && <Suspense fallback={null}><Wrapped mode="perso" onClose={() => setStory(false)} onSwitch={onSwitch} /></Suspense>}
      {lb && <Lightbox photos={lb.list} index={lb.i} setIndex={(v) => setLb((s) => {
        const i = typeof v === "function" ? v(s.i) : v;
        return i === null ? null : { ...s, i };
      })} />}
    </div>
  );
}
