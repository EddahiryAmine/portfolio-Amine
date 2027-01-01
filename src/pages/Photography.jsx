import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import LangSwitch from "../components/LangSwitch.jsx";
import Lightbox from "../components/Lightbox.jsx";
import ModeSwitch from "../components/ModeSwitch.jsx";
import Board from "../components/journey/Board.jsx";
import Journey from "../components/journey/Journey.jsx";
import Terminus from "../components/journey/Terminus.jsx";
import { buildJourney } from "../components/journey/stops.js";
import { PHOTOS } from "../data/photos.js";
import { PROFILE, SPOTIFY } from "../data/content.js";
import { useT } from "../i18n/lang.jsx";
import { unlockAudio } from "../lib/audioUnlock.js";
import { scrollToEl, scrollToTop } from "../lib/smooth.js";
import me1 from "../assets/perso-1.webp";
import me2 from "../assets/perso-2.webp";
import me3 from "../assets/perso-3.webp";

// Story « côté perso » (chargée au calme, ouverte au clic) et galerie complète (chargée à la demande).
const Wrapped = lazy(() => import("../components/Wrapped.jsx"));
const PhotoWall = lazy(() => import("../components/PhotoWall.jsx"));
const Exhibition = lazy(() => import("../components/Exhibition.jsx"));
// Appelle onReady une fois la galerie affichée (la page a alors sa vraie hauteur).
function Ready({ onReady }) { useEffect(() => { onReady(); }, []); return null; } // eslint-disable-line react-hooks/exhaustive-deps

// Côté perso : un voyage d'une journée à Casablanca. Tableau des départs, six arrêts reliés par un chemin,
// puis l'arrivée (billet, bande-son, Instagram) et, sur demande, toute la galerie.
export default function Photography({ onSwitch }) {
  const { t } = useT();
  const { stops, flat } = useMemo(() => buildJourney(PHOTOS), []);
  const [lb, setLb] = useState(null); // { list, i }
  const [story, setStory] = useState(false);
  const [all, setAll] = useState(false);
  const sky = useRef(null);
  useEffect(() => { const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 2500)); idle(() => import("../components/Wrapped.jsx")); }, []);

  // Les cibles ont un scroll-margin-top (barre du haut) : respecté par Lenis comme par le défilement natif.
  const go = (id) => scrollToEl(document.getElementById(id));
  const openStory = () => { unlockAudio(); setStory(true); };
  const toSound = () => { go("bande-son"); document.querySelector("#bande-son .sp-facade")?.click(); };
  const openAll = () => (all ? go("galerie") : setAll(true));

  return (
    <div className="perso jn-page">
      <div className="jn-sky" ref={sky} aria-hidden="true"><span className="jn-stars" /><span className="jn-sun" /></div>
      <div className="grain" />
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

      <Board stops={stops} onBoard={() => go("arret-" + stops[0].id)} onStop={(id) => go("arret-" + id)} onStory={openStory} storyCover={me1} />
      <Journey stops={stops} sky={sky} onOpen={(i) => setLb({ list: flat, i })} />
      <Terminus stops={stops} total={flat.length} count={PHOTOS.length} all={all} onReplay={scrollToTop} onStory={openStory} onAll={openAll} portraits={[me1, me2, me3]} />

      {all && (
        <div id="galerie" className="jn-gal">
          <Suspense fallback={<div className="page-load" aria-hidden="true" />}>
            <PhotoWall photos={PHOTOS} onOpen={(list, i) => setLb({ list, i })}
              renderExpo={(list) => <Exhibition key={list.length + (list[0]?.key || "")} photos={list} onOpen={(i) => setLb({ list, i })} />} />
            <Ready onReady={() => go("galerie")} />
          </Suspense>
        </div>
      )}

      <footer className="pfoot">
        <span>Amine Eddahiry, Casablanca. <a href={PROFILE.instagram} target="_blank" rel="noopener noreferrer">{PROFILE.handle}</a></span>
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
