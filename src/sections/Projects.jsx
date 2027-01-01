import Icon from "../components/Icons.jsx";
import Reveal from "../components/Reveal.jsx";
import SectionHead from "../components/SectionHead.jsx";
import { PROJECTS } from "../data/content.js";
import { CASES } from "../data/cases.js";
import { useT } from "../i18n/lang.jsx";

// Lumière qui suit le curseur sur les cartes.
const glow = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--gx", e.clientX - r.left + "px");
  e.currentTarget.style.setProperty("--gy", e.clientY - r.top + "px");
};

// Projets : les études de cas en grand (captures), puis les autres projets en lignes sobres.
export default function Projects() {
  const { t, p } = useT();
  const featured = PROJECTS.filter((x) => CASES[x.slug]);
  const others = PROJECTS.filter((x) => !CASES[x.slug]);
  return (
    <section id="projets" className="sx">
      <div className="wrap">
        <SectionHead title={t("proj.title")} lead={t("proj.lead")} />
        <div className="pj-feat">
          {featured.map((pr, i) => {
            const c = CASES[pr.slug];
            const shots = c.shots.slice(0, c.shots[0]?.kind === "phone" ? 3 : 1);
            return (
              <Reveal key={pr.slug} delay={i * 0.08} className={"pj-cell" + (i === 0 ? " pj-lead" : "")}>
                <a className="pj-card" href={`#projet/${pr.slug}`} style={{ "--acc": c.accent }} onPointerMove={glow}>
                  <span className={"pj-media " + (shots[0]?.kind || "none")} aria-hidden="true">
                    {shots.length
                      ? shots.map((s, k) => <img key={k} src={s.src} alt="" loading="lazy" />)
                      : <span className="pj-glyph">{pr.tags.slice(0, 3).map((x) => <i key={x}>{x}</i>)}</span>}
                  </span>
                  <span className="pj-body">
                    <span className="pj-type">{p(c.type)}</span>
                    <b className="pj-title">{p(pr.title)}</b>
                    <span className="pj-sum">{p(c.teaser)}</span>
                    <span className="pj-foot">
                      <span className="pj-tags">{pr.tags.slice(0, 4).map((x) => <i key={x}>{x}</i>)}</span>
                      <span className="pj-go"><span>{t("cs.read")}</span><Icon name="arrow" size={16} /></span>
                    </span>
                  </span>
                </a>
              </Reveal>
            );
          })}
        </div>

        {others.length > 0 && (
          <Reveal className="pj-others">
            <h3 className="pj-others-t">{t("proj.others")}</h3>
            <ul className="pj-list">
              {others.map((pr) => (
                <li key={pr.slug} className="pj-row">
                  <span className="pj-row-t"><b>{p(pr.title)}</b><small>{p(pr.status)}</small></span>
                  <span className="pj-row-d">{p(pr.text)}</span>
                  <span className="pj-row-tags">{pr.tags.slice(0, 4).map((x) => <i key={x}>{x}</i>)}</span>
                  <span className="pj-row-a">
                    {pr.repo && (
                      <a href={pr.repo} target="_blank" rel="noopener noreferrer" aria-label={t("proj.codeOf", { x: p(pr.title) })}>
                        <Icon name="github" size={16} />{t("proj.code")}
                      </a>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </Reveal>
        )}
      </div>
    </section>
  );
}
