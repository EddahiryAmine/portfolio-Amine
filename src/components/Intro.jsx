import { useEffect, useState } from "react";
import { HELLO, PROFILE } from "../data/content.js";
import { reducedMotion } from "../hooks/useReducedMotion.js";
import { useT } from "../i18n/lang.jsx";

// Écran d'arrivée : « bonjour » dans plusieurs langues, en fondu doux, puis le rideau se lève vers le haut.
// Rejoué une seule fois par visite.
const SEEN = "intro-hello";
const STEP = 230; // durée de chaque langue (ms)

export default function Intro({ phase, setPhase }) {
  const { t, lang } = useT();
  const words = [...HELLO.filter(([, l]) => l !== "fr" && l !== "en"), lang === "en" ? ["Hello", "en"] : ["Bonjour", "fr"]];
  const last = words.length - 1;
  const [i, setI] = useState(0);

  useEffect(() => {
    if (phase) return;
    let seen = false;
    try { seen = sessionStorage.getItem(SEEN) === "1"; } catch { /* navigation privée */ }
    if (seen || reducedMotion()) { setPhase(2); return; }
    if (i < last) { const a = setTimeout(() => setI(i + 1), i === 0 ? 520 : STEP); return () => clearTimeout(a); }
    const b = setTimeout(() => setPhase(1), 1000); // le dernier mot reste un instant
    return () => clearTimeout(b);
  }, [i, phase]);
  useEffect(() => {
    if (phase !== 1) return;
    try { sessionStorage.setItem(SEEN, "1"); } catch { /* navigation privée */ }
    const c = setTimeout(() => setPhase(2), 950);
    return () => clearTimeout(c);
  }, [phase]);

  if (phase === 2) return null;
  const [word, code] = words[i];
  const final = i === last;
  return (
    <div className={"hello" + (phase ? " out" : "")} role="status" aria-label={t("intro.welcome")} onClick={() => setPhase(1)}>
      <div className="hello-glow" aria-hidden="true" />
      <p className={"hello-word" + (final ? " final" : "")} key={i} lang={code}><span className="hello-dot" aria-hidden="true" />{word}</p>
      {final && <p className="hello-name">{PROFILE.name}</p>}
      <div className="hello-bar" aria-hidden="true"><i style={{ transform: `scaleX(${(i + 1) / words.length})` }} /></div>
      <button className="hello-skip" onClick={(e) => { e.stopPropagation(); setPhase(1); }}>{t("intro.skip")}</button>
    </div>
  );
}
