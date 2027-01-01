import Icon from "../components/Icons.jsx";
import Reveal from "../components/Reveal.jsx";
import SectionHead from "../components/SectionHead.jsx";
import { CERTIFICATIONS, CERT_TOTAL, EDUCATION, PROFILE } from "../data/content.js";
import { useT } from "../i18n/lang.jsx";

// Formation et certifications côte à côte : les diplômes à gauche, les certifications à droite.
export default function Credentials() {
  const { t, p } = useT();
  const feat = CERTIFICATIONS.find((c) => c.featured);
  const rest = CERTIFICATIONS.filter((c) => c !== feat);
  const meta = (c) => [c.issuer, p(c.year)].filter(Boolean).join(", ");
  return (
    <section id="formation" className="sx">
      <div className="wrap">
        <SectionHead title={t("cred.title")} lead={t("cred.lead")} />
        <div className="cr">
          <Reveal className="cr-col">
            <h3 className="cr-t"><Icon name="cap" size={18} />{t("edu.title")}</h3>
            <ol className="cr-edu">
              {EDUCATION.map((e) => (
                <li key={e.years + e.place}>
                  <span className="cr-y">{e.years}</span>
                  <div><b>{p(e.title)}</b><small>{e.place}</small>{p(e.text) && <p>{p(e.text)}</p>}</div>
                </li>
              ))}
            </ol>
          </Reveal>

          <Reveal delay={0.1} className="cr-col" id="certifs">
            <h3 className="cr-t"><Icon name="award" size={18} />Certifications</h3>
            {feat && (
              <a className="cr-feat" href={PROFILE.linkedinCerts} target="_blank" rel="noopener noreferrer" style={{ "--c": feat.color }}>
                <span className="cr-badge">{feat.mono}</span>
                <span className="cr-feat-t">
                  <small>{[p(feat.kind), p(feat.year)].filter(Boolean).join(", ")}</small>
                  <b>{p(feat.title)}</b>
                  <span>{feat.issuer}</span>
                </span>
                <em>{t("certs.verified")}</em>
              </a>
            )}
            <ul className="cr-list">
              {rest.map((c, i) => (
                <li key={i} style={{ "--c": c.color }}>
                  <span className="cr-mono">{c.mono}</span>
                  <span><b>{p(c.title)}</b>{meta(c) && <small>{meta(c)}</small>}</span>
                </li>
              ))}
            </ul>
            <a className="cr-all" href={PROFILE.linkedinCerts} target="_blank" rel="noopener noreferrer">
              <b>{CERT_TOTAL}</b><span>{t("certs.all")}</span><Icon name="arrow" size={16} />
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
