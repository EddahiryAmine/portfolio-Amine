import { useEffect } from "react";
import { reducedMotion } from "../hooks/useReducedMotion.js";
import { useT } from "../i18n/lang.jsx";

// Écran d'arrivée : un obturateur d'appareil photo qui s'ouvre sur le site (une fois par visite).
const SEEN = "intro-shutter";
export default function Intro({ phase, setPhase }) {
  const { t } = useT();
  useEffect(() => {
    if (phase) return;
    let seen = false;
    try { seen = sessionStorage.getItem(SEEN) === "1"; } catch { /* navigation privée */ }
    if (seen || reducedMotion()) { setPhase(2); return; }
    const a = setTimeout(() => setPhase(1), 650); // l'obturateur s'ouvre
    return () => clearTimeout(a);
  }, [phase]);
  useEffect(() => {
    if (phase !== 1) return;
    try { sessionStorage.setItem(SEEN, "1"); } catch { /* navigation privée */ } // vue une fois : pas rejouée pendant la visite
    const b = setTimeout(() => setPhase(2), 900);
    return () => clearTimeout(b);
  }, [phase]);

  if (phase === 2) return null;
  return (
    <div className={"shutter" + (phase ? " open" : "")} role="status" aria-label={t("intro.welcome")} onClick={() => setPhase(2)}>
      <div className="shutter-blades" aria-hidden="true">{Array.from({ length: 6 }, (_, k) => <i key={k} style={{ "--k": k }} />)}</div>
      <span className="shutter-ring" aria-hidden="true" />
    </div>
  );
}
