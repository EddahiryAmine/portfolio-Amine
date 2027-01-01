import { useEffect, useState } from "react";
import Clock from "./Clock.jsx";
import Icon from "./Icons.jsx";
import { reducedMotion } from "../hooks/useReducedMotion.js";

// Fenêtre d'éditeur dans le hero : le profil d'Amine écrit en C#, tapé à l'arrivée sur la page.
// Même contenu que les chiffres clés (poste, entreprise, stack, certification, ville et heure locale).
const tok = (k, s) => ({ k, s });
const CODE = (en) => [
  [tok("kw", "var"), tok("", " amine = "), tok("kw", "new"), tok("", " "), tok("ty", "Engineer")],
  [tok("", "{")],
  [tok("", "    Role    = "), tok("st", '".NET Software Engineer"'), tok("", ",")],
  [tok("", "    Company = "), tok("st", '"Capgemini"'), tok("", ","), tok("cm", en ? " // since 2026" : " // depuis 2026")],
  [tok("", "    Stack   = ["), tok("st", '"C#"'), tok("", ", "), tok("st", '".NET"'), tok("", ", "), tok("st", '"Java"'), tok("", "],")],
  [tok("", "    Cert    = "), tok("st", '"Java SE 17"'), tok("", ","), tok("cm", " // Oracle")],
  [tok("", "    City    = "), tok("st", '"Casablanca"'), tok("", ","), tok("cm", " // "), tok("clock", "00:00:00")],
  [tok("", "};")],
];
const TYPE_MS = 1700;

export default function CodeCard({ start, lang }) {
  const en = lang === "en";
  const lines = CODE(en);
  const total = lines.reduce((n, l) => n + l.reduce((m, t) => m + t.s.length, 0), 0);
  const [n, setN] = useState(() => (reducedMotion() ? total : 0));

  useEffect(() => {
    if (!start || n >= total) return;
    let raf, t0;
    const tick = (now) => {
      t0 ??= now + 250;
      const k = Math.min(1, Math.max(0, (now - t0) / TYPE_MS));
      setN(Math.round(k * total));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [start]); // eslint-disable-line react-hooks/exhaustive-deps

  const done = n >= total;
  // Ligne où se trouve le curseur : celle où s'arrête la saisie (la dernière une fois tout tapé).
  let caretLine = lines.length - 1;
  for (let li = 0, acc = 0; li < lines.length; li++) {
    acc += lines[li].reduce((m, t) => m + t.s.length, 0);
    if (n < acc) { caretLine = li; break; }
  }
  let left = n;
  const rows = lines.map((line, li) => {
    const parts = [];
    for (const [ti, t] of line.entries()) {
      if (left <= 0) break;
      const shown = Math.min(left, t.s.length);
      left -= shown;
      if (t.k === "clock") parts.push(<span key={ti} className="k-cm">{done ? <Clock /> : t.s.slice(0, shown)}</span>);
      else parts.push(<span key={ti} className={t.k ? "k-" + t.k : undefined}>{t.s.slice(0, shown)}</span>);
    }
    return (
      <div className="cc-l" key={li}>
        <span className="cc-n">{li + 1}</span>
        <code>{parts}{li === caretLine && <i className="cc-caret" />}</code>
      </div>
    );
  });

  const label = en
    ? "Amine Eddahiry, .NET Software Engineer at Capgemini since 2026, Oracle certified Java SE 17, based in Casablanca."
    : "Amine Eddahiry, Software Engineer .NET chez Capgemini depuis 2026, certifié Oracle Java SE 17, à Casablanca.";
  return (
    <figure className={"cc" + (start ? " on" : "")} aria-label={label}>
      <div className="cc-bar" aria-hidden="true">
        <span className="cc-dots"><i /><i /><i /></span>
        <span className="cc-tab"><b>C#</b> Amine.cs</span>
      </div>
      <pre className="cc-code" aria-hidden="true">{rows}</pre>
      <div className="cc-status" aria-hidden="true">
        <span><Icon name="branch" size={12} /> main</span>
        <span className={done ? "ok" : undefined}>{done ? (en ? "Build succeeded" : "Build réussi") : en ? "Typing…" : "Saisie…"}</span>
        <span>UTF-8</span>
      </div>
    </figure>
  );
}
