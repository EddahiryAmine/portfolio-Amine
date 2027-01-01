import { useEffect, useRef, useState } from "react";
import SITE from "../data/site.json";
import { reducedMotion } from "../hooks/useReducedMotion.js";
import { useT } from "../i18n/lang.jsx";

// Intro « la ligne » : le nom se déchiffre lettre par lettre (des symboles de code qui se figent en lettres)
// au-dessus d’une ligne qui se trace (compteur 0 → 100), puis l’écran s’ouvre en deux le long de cette ligne
// et dévoile l’accueil. Une fois par visite, passable d’un clic.
const SEEN = "intro-v27";
const DRAW = 1500; // durée du tracé (ms)
const GLYPHS = "{}<>/\\=+*#%&$[]01ABCDEFXYZ";
const STEP = 55; // une lettre se fige toutes les 55 ms
const glyph = (i, tick) => GLYPHS[(i * 7 + tick * 13) % GLYPHS.length];

export default function Intro({ phase, setPhase }) {
  const { t, p } = useT();
  const [n, setN] = useState(0);
  const [tick, setTick] = useState(0);
  const line = useRef(null);

  // Déchiffrage : un symbole différent toutes les 40 ms jusqu’à ce que chaque lettre soit figée.
  useEffect(() => {
    if (phase) return;
    const id = setInterval(() => setTick((k) => k + 1), 40);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase) return;
    let seen = false;
    try { seen = sessionStorage.getItem(SEEN) === "1"; } catch { /* stockage indisponible */ }
    if (seen || reducedMotion()) { setPhase(2); return; }
    let raf, start, done;
    const ease = (x) => 1 - Math.pow(1 - x, 3);
    const tick = (now) => {
      start ??= now + 350; // laisse le nom apparaître avant de tracer
      const k = Math.min(1, Math.max(0, (now - start) / DRAW)), v = ease(k);
      if (line.current) line.current.style.transform = `scaleX(${v})`;
      setN(Math.round(v * 100));
      if (k < 1) raf = requestAnimationFrame(tick);
      else done = setTimeout(() => setPhase(1), 260);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); clearTimeout(done); };
  }, [phase]);

  useEffect(() => {
    if (phase !== 1) return;
    try { sessionStorage.setItem(SEEN, "1"); } catch { /* stockage indisponible */ }
    const id = setTimeout(() => setPhase(2), 1150);
    return () => clearTimeout(id);
  }, [phase]);

  if (phase === 2) return null;
  const name = SITE.profile.name;
  const elapsed = tick * 40;
  const headline = p(SITE.headline) || SITE.role;
  const solvedHead = Math.max(0, Math.floor((elapsed - 450) / 18));
  let i = 0;
  return (
    <div className={"ix" + (phase ? " out" : "")} role="status" aria-label={t("intro.welcome")} onClick={() => setPhase(1)}>
      <div className="ix-half ix-top">
        <p className="ix-name" aria-hidden="true">
          {name.split(" ").map((w, wi) => (
            <span className="ix-w" key={wi}>{[...w].map((c) => {
              const k = i++, solved = elapsed >= 180 + k * STEP;
              return <span key={k} className={solved ? "ok" : ""} style={{ "--i": k }}><b>{c}</b>{!solved && <i>{glyph(k, tick)}</i>}</span>;
            })}</span>
          ))}
        </p>
      </div>
      <div className="ix-line" aria-hidden="true"><i ref={line} /></div>
      <div className="ix-half ix-bot">
        <div className="ix-meta" aria-hidden="true">
          <span>{[...headline].map((c, k) => (k < solvedHead || c === " " ? c : k < solvedHead + 6 ? glyph(k, tick) : "")).join("")}</span>
          <span className="ix-n">{String(n).padStart(3, "0")}</span>
        </div>
      </div>
      <button className="ix-skip" onClick={(e) => { e.stopPropagation(); setPhase(1); }}>{t("intro.skip")}</button>
    </div>
  );
}
