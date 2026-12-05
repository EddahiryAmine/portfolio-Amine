import { useEffect, useRef, useState } from "react";
import FA from "./fa.jsx";
import { api } from "./parts.jsx";
import portrait from "../../assets/amine.webp";
import cover from "../../assets/photos/tour-hassan-orage.webp";

// Connexion à l'espace admin : sobre et professionnelle (écran partagé, photo à gauche, formulaire à droite).
// Toute la sécurité est côté serveur (api/admin.js).
const NAME = "Amine";
const MESSAGES = {
  429: "Trop de tentatives. Réessaie dans 15 minutes.",
  503: "Espace admin non configuré.",
  502: "Service momentanément indisponible.",
};

export default function Login({ needCode, onDone, notice }) {
  const [pass, setPass] = useState(""), [code, setCode] = useState(""), [show, setShow] = useState(false);
  const [state, setState] = useState("idle"); // idle | busy | ok | err
  const [err, setErr] = useState(notice || "");
  const [time, setTime] = useState("");
  const codeRef = useRef(null);

  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }));
    tick(); const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (state === "busy" || state === "ok") return;
    setErr(""); setState("busy");
    const r = await api("login", { method: "POST", body: { password: pass, code } });
    if (r.ok) { setState("ok"); setPass(""); setTimeout(onDone, 500); return; }
    setState("err"); setCode("");
    setErr(MESSAGES[r.status] || "Mot de passe ou code incorrect.");
    setTimeout(() => setState((s) => (s === "err" ? "idle" : s)), 600);
  };
  const busy = state === "busy" || state === "ok";
  const ready = pass && (!needCode || code.length === 6);
  const h = new Date().getHours(), hello = h >= 5 && h < 18 ? "Bonjour" : "Bonsoir";

  return (
    <div className="lg-page">
      {/* Panneau photo */}
      <aside className="lg-art" style={{ backgroundImage: `url(${cover})` }}>
        <div className="lg-art-top"><span className="lg-mark">A</span>Portfolio · Administration</div>
        <div className="lg-art-bottom">
          <p className="lg-quote">« Modifier, publier, et le site se met à jour tout seul. »</p>
          <p className="lg-meta"><FA name="camera" /> Photo : La Tour Hassan sous l’orage · {time}</p>
        </div>
      </aside>

      {/* Formulaire */}
      <main className="lg-main">
        <form className={"lg-card" + (state === "err" ? " shake" : "")} onSubmit={submit} noValidate>
          <img className="lg-avatar" src={portrait} alt="" />
          <h1>{hello}, {NAME}</h1>
          <p className="lg-sub">Connecte-toi pour gérer ton portfolio.</p>

          <label className="lg-field">
            <span>Mot de passe</span>
            <span className="lg-input">
              <FA name="lock" className="lg-ico" />
              <input type={show ? "text" : "password"} value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="current-password"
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

          <p className={"lg-err" + (err ? " show" : "")} role="alert"><FA name="alert" />{err || " "}</p>

          <button className={"lg-btn" + (state === "ok" ? " ok" : "")} disabled={busy || !ready}>
            {state === "busy" ? <><FA name="spinner" spin /> Vérification…</> : state === "ok" ? <><FA name="ok" /> Connecté</> : "Se connecter"}
          </button>

          <ul className="lg-trust">
            <li><FA name="shield" />Connexion chiffrée</li>
            <li><FA name="phone" />Double authentification</li>
            <li><FA name="incognito" />Page privée</li>
          </ul>
        </form>
        <a className="lg-back" href="/"><FA name="web" /> Retour au site</a>
      </main>
    </div>
  );
}
