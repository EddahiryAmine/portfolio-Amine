import Clock from "../components/Clock.jsx";
import Count from "../components/Count.jsx";
import Reveal from "../components/Reveal.jsx";
import SectionHead from "../components/SectionHead.jsx";
import SITE from "../data/site.json";
import { useT } from "../i18n/lang.jsx";
import { useInView } from "../hooks/useInView.js";
import about1 from "../assets/about-1.webp";
import about2 from "../assets/about-2.webp";

// Tuile Langues : jauges circulaires qui se remplissent à l’apparition.
function Languages() {
  const { t, p } = useT();
  const [ref, seen] = useInView(0.3);
  return (
    <div className={"b b-lang" + (seen ? " in" : "")} ref={ref}>
      <small className="b-lab">{t("about.langs")}</small>
      <div className="langs">
        {SITE.languages.map((l, i) => (
          <div className="lang" key={l.code} style={{ "--v": l.level, "--d": i * 0.15 + "s" }}>
            <span className="ring-g" aria-hidden="true">
              <svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" /><circle className="fill" cx="22" cy="22" r="19" pathLength="100" /></svg>
              <b lang={l.code}>{l.code.toUpperCase()}</b>
            </span>
            <span className="lang-t">
              <strong>{p(l.name)}</strong>
              <small>{p(l.label)}</small>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// « En bref » : le résumé du CV (modifiable dans /admin), des photos et quelques repères.
export default function About() {
  const { t, p } = useT();
  return (
    <section id="about" className="sx">
      <div className="wrap">
        <SectionHead title={t("about.title")} />
        <Reveal className="bento">
          <div className="b b-text">
            <p className="about">{p(SITE.summary)}</p>
            <p className="b-sign">{SITE.profile.name}<span>{p(SITE.headline)}</span></p>
          </div>
          <div className="b b-photo"><img src={about1} alt={t("about.photoAlt")} loading="lazy" /><span>{SITE.company}, Casablanca</span></div>
          <div className="b b-stat"><b><Count to={SITE.experience.length} /></b><small>{t("about.exp")}</small></div>
          <div className="b b-cert"><b>Java SE 17</b><small>{t("about.certPro")}</small></div>
          <div className="b b-clock"><small>Casablanca</small><b><Clock /></b><span className="live"><i />{t("about.live")}</span></div>
          <div className="b b-pres"><img src={about2} alt={t("about.presAlt")} loading="lazy" /><span>{t("about.pres")}</span></div>
          <div className="b b-stat2"><b><Count to={SITE.certTotal} /></b><small>{t("about.certs")}</small></div>
          <Languages />
        </Reveal>
      </div>
    </section>
  );
}
