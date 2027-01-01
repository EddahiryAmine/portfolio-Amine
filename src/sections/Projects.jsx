import { useEffect, useRef } from "react";
import Icon from "../components/Icons.jsx";
import Reveal from "../components/Reveal.jsx";
import SectionHead from "../components/SectionHead.jsx";
import { PROJECTS } from "../data/content.js";
import { CASES } from "../data/cases.js";
import { TECH, techColor } from "../data/tech.js";
import { useT } from "../i18n/lang.jsx";
import { clamp01, trackScroll } from "../lib/scrollfx.js";

// Lumière qui suit le curseur sur les cartes.
const glow = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--gx", e.clientX - r.left + "px");
  e.currentTarget.style.setProperty("--gy", e.clientY - r.top + "px");
};

// Couleur de langage façon GitHub pour les dépôts.
const LANG = { "C#": "#178600", ".NET": "#512BD4", Laravel: "#FF2D20", PHP: "#4F5D95", Java: "#B07219", TypeScript: "#3178C6", JavaScript: "#F1E05A" };
const langColor = (name) => LANG[name] || (TECH.find((x) => x.name === name) ? techColor(TECH.find((x) => x.name === name)) : "#8B93A7");

// Maquette animée pour le projet sans captures publiables (vérification de la carte d'identité).
function IdMock({ en }) {
  return (
    <span className="idm">
      <span className="idm-phone">
        <span className="idm-card">
          <span className="idm-ph" />
          <span className="idm-lines"><i /><i /><i /></span>
          <span className="idm-chip" />
          <span className="idm-scan" />
        </span>
        <span className="idm-steps">
          <span><i />{en ? "Card read over NFC" : "Carte lue en NFC"}</span>
          <span><i />{en ? "Checked with Mon eID" : "Vérifiée avec Mon eID"}</span>
          <span><i />{en ? "Access granted (Keycloak)" : "Accès accordé (Keycloak)"}</span>
        </span>
      </span>
    </span>
  );
}

// Projets : les études de cas en cartes qui s'empilent au défilement, puis les autres projets façon dépôts GitHub.
export default function Projects() {
  const { t, p, lang } = useT();
  const featured = PROJECTS.filter((x) => CASES[x.slug]);
  const others = PROJECTS.filter((x) => !CASES[x.slug]);
  const stack = useRef(null);

  // Quand la carte suivante arrive, la précédente recule légèrement et s'assombrit.
  useEffect(() => {
    const cards = [...stack.current.querySelectorAll(".pj-s")];
    let tops = [], hs = [];
    const measure = () => {
      tops = cards.map((c) => parseFloat(getComputedStyle(c).top) || 0);
      hs = cards.map((c) => c.offsetHeight);
    };
    measure();
    addEventListener("resize", measure);
    // 0 tant que la carte suivante ne chevauche pas la carte collée, 1 quand elle l'a recouverte.
    const offs = cards.slice(1).map((next, k) => trackScroll(next, (r) => {
      const bottom = tops[k] + hs[k], end = tops[k + 1];
      cards[k].style.setProperty("--p", clamp01((bottom - r.top) / Math.max(1, bottom - end)).toFixed(4));
    }));
    return () => { removeEventListener("resize", measure); offs.forEach((f) => f()); };
  }, []);

  return (
    <section id="projets" className="sx">
      <div className="wrap">
        <SectionHead title={t("proj.title")} lead={t("proj.lead")} />
        <div className="pj-stack" ref={stack}>
          {featured.map((pr, i) => {
            const c = CASES[pr.slug];
            const shots = c.shots.slice(0, c.shots[0]?.kind === "phone" ? 3 : 1);
            const kind = shots[0]?.kind || "mock";
            return (
              <article key={pr.slug} className="pj-s" style={{ "--i": i, "--acc": c.accent }}>
                <a className="pj-c" href={`#projet/${pr.slug}`} onPointerMove={glow}>
                  <span className="pj-txt">
                    <span className="pj-top">
                      <code>{String(i + 1).padStart(2, "0")}/{String(featured.length).padStart(2, "0")}</code>
                      {p(c.type).split(" · ").map((x) => <span key={x}>{x}</span>)}
                    </span>
                    <h3 className="pj-title">{p(pr.title)}</h3>
                    <span className="pj-sum">{p(c.teaser)}</span>
                    <span className="pj-kpi">
                      {c.highlights.slice(0, 3).map((h, k) => <span key={k}><b>{h.v}</b><small>{p(h.l)}</small></span>)}
                    </span>
                    <span className="pj-foot">
                      <span className="pj-tags">{pr.tags.slice(0, 5).map((x) => <i key={x}>{x}</i>)}</span>
                      <span className="pj-go">{t("cs.read")}<Icon name="arrow" size={16} /></span>
                    </span>
                  </span>
                  <span className={"pj-media " + kind} aria-hidden="true">
                    {shots.length ? shots.map((s, k) => <img key={k} src={s.src} alt="" loading="lazy" />) : <IdMock en={lang === "en"} />}
                  </span>
                </a>
              </article>
            );
          })}
        </div>

        {others.length > 0 && (
          <div className="pj-others">
            <h3 className="pj-others-t">{t("proj.others")}</h3>
            <ul className="repos">
              {others.map((pr, i) => (
                <Reveal as="li" key={pr.slug} delay={i * 0.06} className="repo" onPointerMove={glow}>
                  <span className="repo-h">
                    <Icon name={pr.repo ? "github" : "folder"} size={16} />
                    <b>{p(pr.title)}</b>
                    <span className="repo-vis">{pr.repo ? "Public" : lang === "en" ? "Private" : "Privé"}</span>
                  </span>
                  <code className="repo-path">{pr.repo ? pr.repo.replace(/^https?:\/\/github\.com\//, "") : `${lang === "en" ? "internship" : "stage"}/${pr.slug}`}</code>
                  <p className="repo-d">{p(pr.text)}</p>
                  <span className="repo-f">
                    <span className="repo-lang"><i style={{ background: langColor(pr.tags[0]) }} />{pr.tags[0]}</span>
                    {pr.tags.slice(1, 4).map((x) => <span key={x} className="repo-t">{x}</span>)}
                  </span>
                  <span className="repo-b">
                    <small>{p(pr.status)}</small>
                    {pr.repo && (
                      <a href={pr.repo} target="_blank" rel="noopener noreferrer" aria-label={t("proj.codeOf", { x: p(pr.title) })}>
                        <Icon name="github" size={15} />{t("proj.code")}
                      </a>
                    )}
                  </span>
                </Reveal>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
