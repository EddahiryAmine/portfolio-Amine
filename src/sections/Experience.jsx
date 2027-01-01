import Reveal from "../components/Reveal.jsx";
import SectionHead from "../components/SectionHead.jsx";
import { EXPERIENCE } from "../data/content.js";
import { useT } from "../i18n/lang.jsx";
import capgemini from "../assets/logos/capgemini.png";
import eqdom from "../assets/logos/eqdom.png";

// Logos des entreprises (clé = champ `logo`). Sans logo : monogramme aux couleurs choisies.
const LOGOS = { capgemini, eqdom };

export default function Experience() {
  const { t, p } = useT();
  return (
    <section id="parcours" className="sx">
      <div className="wrap sx-split">
        <div className="sx-side"><SectionHead title={t("exp.title")} lead={t("exp.lead")} /></div>
        <ol className="xp">
          {EXPERIENCE.map((x, i) => (
            <Reveal as="li" key={i} delay={i * 0.06} className={"xp-i" + (x.current ? " cur" : "")}>
              <div className="xp-when">
                <span>{p(x.date)}</span>
                {x.current && <em><i aria-hidden="true" />{t("exp.now")}</em>}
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
          ))}
        </ol>
      </div>
    </section>
  );
}
