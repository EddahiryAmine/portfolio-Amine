import { useEffect, useRef, useState } from "react";
import FA from "./fa.jsx";
import { api } from "./parts.jsx";
import { PHOTOS } from "../../data/photos.js";
import portrait from "../../assets/amine.webp";

// Connexion à l'espace admin. À gauche : diaporama de mes photos (fondu + zoom lent, barres façon « story »).
// À droite : formulaire sobre, cadenas animé et alertes. Toute la sécurité est côté serveur (api/admin.js).
const NAME = "Amine";
const SLIDE_MS = 6000;
const PICKS = ["tour-hassan-orage", "foret-de-mats", "voiliers-au-crepuscule", "avenue-des-palmiers", "tours-jumelles", "facade-doree", "barques-du-bouregreg"];
const SLIDES = PICKS.map((k) => PHOTOS.find((p) => p.key === k)).filter(Boolean);
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const ALERTS = {
  invalid: { kind: "err", icon: "alert", title: "Accès refusé", text: "Mot de passe ou code incorrect." },
  429: { kind: "warn", icon: "ban", title: "Trop de tentatives", text: "Réessaie dans 15 minutes." },
  503: { kind: "warn", icon: "server", title: "Indisponible", text: "Espace admin non configuré." },
  502: { kind: "warn", icon: "server", title: "Service indisponible", text: "Réessaie dans un instant." },
  ok: { kind: "ok", icon: "ok", title: "Identité vérifiée", text: "Ouverture de l’espace admin…" },
};

// Diaporama de photos
function Slides({ leaving }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || reduced() || SLIDES.length < 2) return;
    const id = setTimeout(() => setI((v) => (v + 1) % SLIDES.length), SLIDE_MS);
    return () => clearTimeout(id);
  }, [i, paused]);
  const cur = SLIDES[i];
  if (!cur) return <aside className="lg-art" />;
  return (
    <aside className={"lg-art" + (leaving ? " leave" : "")} onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)} aria-hidden="true">
      {SLIDES.map((s, k) => (
        <div key={s.key} className={"lg-slide" + (k === i ? " on" : "")} style={{ backgroundImage: `url(${s.md})`, "--o": `${(k * 23) % 60 + 20}% ${(k * 37) % 50 + 25}%` }} />
      ))}
      <div className="lg-bars">
        {SLIDES.map((s, k) => (
          <button key={s.key} className={k < i ? "done" : k === i ? "cur" + (paused ? " paused" : "") : ""} onClick={() => setI(k)} tabIndex={-1}>
            <i style={k === i ? { animationDuration: SLIDE_MS + "ms" } : undefined} key={k === i ? "c" + i : "n"} />
          </button>
        ))}
      </div>
      <div className="lg-cap" key={cur.key}>
        <FA name="camera" /><span>{cur.title.fr}</span><small>{String(i + 1).padStart(2, "0")} / {String(SLIDES.length).padStart(2, "0")}</small>
      </div>
    </aside>
  );
}

// Alerte animée (se ferme seule)
function Alert({ alert, onClose }) {
  useEffect(() => { if (!alert || alert.kind === "ok") return; const t = setTimeout(onClose, 4500); return () => clearTimeout(t); }, [alert]);
  if (!alert) return null;
  return (
    <div className={"lg-alert " + alert.kind} role="alert" key={alert.id}>
      <span className="lg-alert-ico"><FA name={alert.icon} /></span>
      <div><b>{alert.title}</b><small>{alert.text}</small></div>
      {alert.kind !== "ok" && <button onClick={onClose} aria-label="Fermer"><FA name="close" /></button>}
      {alert.kind !== "ok" && <i className="lg-alert-bar" />}
    </div>
  );
}

export default function Login({ needCode, onDone, notice }) {
  const [pass, setPass] = useState(""), [code, setCode] = useState(""), [show, setShow] = useState(false);
  const [state, setState] = useState("idle"); // idle | busy | ok | err
  const [alert, setAlert] = useState(notice ? { kind: "warn", icon: "clock", title: "Session fermée", text: notice, id: 0 } : null);
  const codeRef = useRef(null), passRef = useRef(null);

  const submit = async (e) => {
    e.preventDefault();
    if (state === "busy" || state === "ok") return;
    setAlert(null); setState("busy");
    const r = await api("login", { method: "POST", body: { password: pass, code } });
    if (r.ok) {
      setState("ok"); setPass(""); setAlert({ ...ALERTS.ok, id: Date.now() });
      setTimeout(onDone, reduced() ? 200 : 1300);
      return;
    }
    setState("err"); setCode("");
    setAlert({ ...(ALERTS[r.status] || ALERTS.invalid), id: Date.now() });
    setTimeout(() => setState((s) => (s === "err" ? "idle" : s)), 650);
    passRef.current?.focus();
  };
  const busy = state === "busy" || state === "ok";
  const ready = pass && (!needCode || code.length === 6);
  const h = new Date().getHours(), hello = h >= 5 && h < 18 ? "Bonjour" : "Bonsoir";

  return (
    <div className={"lg-page" + (state === "ok" ? " is-ok" : "")}>
      <Slides leaving={state === "ok"} />
      <Alert alert={alert} onClose={() => setAlert(null)} />

      <main className="lg-main">
        <form className={"lg-card" + (state === "err" ? " shake" : "")} onSubmit={submit} noValidate>
          <div className="lg-head">
            <img className="lg-avatar" src={portrait} alt="" />
            <span className={"lg-lock " + state} aria-hidden="true">
              <svg viewBox="0 0 24 24"><path className="lg-shackle" d="M8 11V8a4 4 0 0 1 8 0v3" /><rect x="5" y="11" width="14" height="10" rx="2.5" /><circle cx="12" cy="16" r="1.4" /></svg>
            </span>
          </div>
          <h1>{hello}, {NAME}</h1>
          <p className="lg-sub">Connecte-toi pour gérer ton portfolio.</p>

          <label className="lg-field">
            <span>Mot de passe</span>
            <span className="lg-input">
              <FA name="key" className="lg-ico" />
              <input ref={passRef} type={show ? "text" : "password"} value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="current-password"
                autoFocus required maxLength={200} disabled={busy} placeholder="••••••••••••" />
              <button type="button" className="lg-eye" onClick={() => setShow(!show)} aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}>
                <FA name={show ? "eyeOff" : "eye"} />
              </button>
            </span>
          </label>

          {needCode && (
            <label className="lg-field">
              <span>Code de vérification <small>(application d’authentification)</small></span>
              <span className="lg-otp" onClick={() => codeRef.current?.focus()}>
                <input ref={codeRef} inputMode="numeric" autoComplete="one-time-code" value={code} disabled={busy} aria-label="Code à 6 chiffres"
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} />
                {Array.from({ length: 6 }, (_, k) => <i key={k} className={code[k] ? "on" : code.length === k ? "cur" : ""}>{code[k] || ""}</i>)}
              </span>
            </label>
          )}

          <button className={"lg-btn" + (state === "ok" ? " ok" : "")} disabled={busy || !ready}>
            {state === "busy" ? <><FA name="spinner" spin /> Vérification…</> : state === "ok" ? <><FA name="ok" /> Connecté</> : <><FA name="lock" /> Se connecter</>}
          </button>

          <ul className="lg-trust">
            <li><FA name="shield" />Connexion chiffrée</li>
            <li><FA name="phone" />Double authentification</li>
          </ul>
        </form>
        <a className="lg-back" href="/"><FA name="web" /> Retour au site</a>
      </main>
    </div>
  );
}
