import { useEffect, useState } from "react";
import Clock from "../Clock.jsx";
import Icon from "../Icons.jsx";
import { reducedMotion } from "../../hooks/useReducedMotion.js";
import { useT } from "../../i18n/lang.jsx";

// Tableau des départs façon gare : chaque lettre tourne sur ses volets avant de se fixer.
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const rnd = (k, tick) => GLYPHS[(k * 7 + tick * 13 + ((k * tick) % 11)) % GLYPHS.length];
const END = 3400; // ms : tout est fixé après ce délai

function useElapsed() {
  const [ms, setMs] = useState(() => (reducedMotion() ? END : 0));
  useEffect(() => {
    if (ms >= END) return;
    const t0 = performance.now();
    const id = setInterval(() => {
      const v = performance.now() - t0;
      setMs(v);
      if (v >= END) clearInterval(id);
    }, 45);
    return () => clearInterval(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return ms;
}

// at : début (ms), step : décalage entre deux lettres. Le texte lisible est donné à part (aria).
function Flaps({ text, at, ms, step = 34, className = "" }) {
  return (
    <span className={"sf " + className} aria-hidden="true">
      {[...text].map((c, k) => {
        const t = ms - at - k * step;
        const shown = c === " " ? "" : t >= 300 ? c : t >= 0 ? rnd(k, Math.floor(ms / 70)) : "";
        return <span key={k} className={"sf-c" + (c === " " ? " sp" : "")}><i key={shown}>{shown}</i></span>;
      })}
    </span>
  );
}

export default function Board({ stops, onBoard, onStop, onStory, storyCover }) {
  const { t, p, lang } = useT();
  const en = lang === "en";
  const ms = useElapsed();
  const up = (s) => s.toLocaleUpperCase(en ? "en" : "fr");
  const status = (i) => (i === 0 ? (en ? "BOARDING" : "EMBARQUEMENT") : en ? "ON TIME" : "À L’HEURE");

  return (
    <section className="bd" aria-labelledby="bd-t">
      <div className="bd-panel">
        <div className="bd-top">
          <span className="bd-dep"><i aria-hidden="true" />{en ? "Departures" : "Départs"}</span>
          <span className="bd-now">{en ? "Local time" : "Heure locale"} <Clock /></span>
        </div>
        <h1 id="bd-t" className="bd-title">
          <span className="jn-sr">{en ? "Casablanca, one day in photos" : "Casablanca, une journée en photos"}</span>
          <Flaps text="CASABLANCA" at={120} ms={ms} step={75} className="sf-xl" />
        </h1>
        <p className="bd-sub">{en ? "One day in photos, from the harbour to the night." : "Une journée en photos, du port à la nuit."}</p>

        <div className="bd-row bd-head" aria-hidden="true">
          <span>{en ? "Time" : "Heure"}</span><span>Destination</span><span>Photos</span><span>{en ? "Status" : "Statut"}</span>
        </div>
        <ol className="bd-rows">
          {stops.map((s, i) => {
            const at = 850 + i * 190;
            return (
              <li key={s.id}>
                <button className={"bd-row" + (i === 0 ? " now" : "")} onClick={() => onStop(s.id)}
                  aria-label={`${s.time}, ${p(s.title)}, ${s.photos.length} photos`}>
                  <Flaps text={s.time} at={at} ms={ms} />
                  <Flaps text={up(p(s.title))} at={at + 60} ms={ms} step={26} className="sf-dest" />
                  <Flaps text={String(s.photos.length).padStart(2, "0")} at={at + 140} ms={ms} />
                  <Flaps text={status(i)} at={at + 200} ms={ms} step={22} className="sf-st" />
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="bd-cta">
        <button className="bd-go" onClick={onBoard}>
          {en ? "Board" : "Embarquer"}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M5 12l7 7 7-7" /></svg>
        </button>
        <button className="wr-launch perso-launch" onClick={onStory}>
          <span className="wr-launch-av"><img src={storyCover} alt="" /></span>
          <span className="wr-launch-t"><b>{en ? "My photo story" : "Ma story photo"}</b><small>{en ? "The city through my lens, in 1 minute" : "La ville à travers mon objectif, en 1 minute"}</small></span>
          <span className="wr-launch-play"><Icon name="play" size={13} /></span>
        </button>
        <p className="bd-lede">{t("perso.lede")}</p>
      </div>
    </section>
  );
}
