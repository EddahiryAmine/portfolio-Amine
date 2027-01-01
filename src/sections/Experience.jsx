import { useRef } from "react";
import Reveal from "../components/Reveal.jsx";
import SectionHead from "../components/SectionHead.jsx";
import { EXPERIENCE } from "../data/content.js";
import { useT } from "../i18n/lang.jsx";
import { clamp01, useScrollFx } from "../lib/scrollfx.js";
import capgemini from "../assets/logos/capgemini.png";
import eqdom from "../assets/logos/eqdom.png";

// Logos des entreprises (clé = champ `logo`). Sans logo : monogramme aux couleurs choisies.
const LOGOS = { capgemini, eqdom };
// Couleur de chaque branche de stage, comme dans un graphe git.
const LANES = ["#22D3EE", "#A78BFA", "#60A5FA", "#F472B6"];

// Identifiant court et stable, façon hash de commit.
const sha = (s) => {
  let h = 0x811c9dc5;
  for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, "0").slice(0, 7);
};
const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Parcours présenté comme l'historique d'un dépôt : le poste actuel sur main (HEAD),
// chaque stage sur sa branche ; le stage qui a mené à l'embauche est fusionné dans main.
export default function Experience() {
  const { t, p, lang } = useT();
  const list = useRef(null);
  // Le tronc se remplit au fil du défilement.
  useScrollFx(list, (r, vh, el) => el.style.setProperty("--p", clamp01((vh * 0.6 - r.top) / r.height).toFixed(4)));
  const head = EXPERIENCE.find((x) => x.current);
  let lane = 0;
  return (
    <section id="parcours" className="sx">
      <div className="wrap sx-split">
        <div className="sx-side">
          <SectionHead title={t("exp.title")} lead={t("exp.lead")} />
          <p className="xp-cmd" aria-hidden="true"><span>$</span> git log --graph --oneline</p>
        </div>
        <ol className="xp git" ref={list}>
          {EXPERIENCE.map((x, i) => {
            const merged = !x.current && head && x.company === head.company;
            const branch = x.current ? null : merged ? "stage/pfe" : "stage/" + slug(x.company);
            const color = x.current ? null : LANES[lane++ % LANES.length];
            return (
              <Reveal as="li" key={i} delay={i * 0.06} className={"xp-i" + (x.current ? " cur" : " br")} style={color ? { "--lane": color } : undefined}>
                <span className="g" aria-hidden="true">{!x.current && <span className="g-br" />}<span className="g-dot" /></span>
                <div className="xp-meta">
                  <code className="xp-sha" aria-hidden="true">{sha(x.company + p(x.title))}</code>
                  {x.current
                    ? <span className="xp-ref head" aria-hidden="true">HEAD → main</span>
                    : <span className="xp-ref" aria-hidden="true">{branch}</span>}
                  {merged && <span className="xp-ref ok">{lang === "en" ? "merged into main" : "fusionnée dans main"}</span>}
                  <span className="xp-date">{p(x.date)}</span>
                  {x.current && <em className="xp-now"><i aria-hidden="true" />{t("exp.now")}</em>}
                </div>
                <article className="xp-body">
                  <header className="xp-head">
                    <span className="xp-logo" style={x.mono ? { background: x.mono.bg, color: x.mono.fg } : undefined}>
                      {LOGOS[x.logo] ? <img src={LOGOS[x.logo]} alt="" loading="lazy" /> : <b>{x.mono?.text || x.company.slice(0, 2)}</b>}
                    </span>
                    <div>
                      <h3>{p(x.title)}</h3>
                      <p className="xp-co">
                        <b>{x.company}</b>
                        {x.client && <span>{t("exp.client")} {x.client}</span>}
                        <span>{p(x.where)}</span>
                      </p>
                    </div>
                  </header>
                  <p className="xp-text">{p(x.text)}</p>
                  <ul className="xp-tags">{x.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
                </article>
              </Reveal>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
