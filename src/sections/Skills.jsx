import { siCss3, siHtml5, siUml } from "simple-icons";
import Reveal from "../components/Reveal.jsx";
import SectionHead from "../components/SectionHead.jsx";
import { STACK, TECH, isDark } from "../data/tech.js";
import { useT } from "../i18n/lang.jsx";

// Logos en plus de ceux de tech.js (technos listées sur le CV).
const EXTRA = {
  HTML: { icon: siHtml5 }, CSS: { icon: siCss3 }, UML: { icon: siUml },
  SQL: { mono: "SQL", color: "#4479A1" }, "VB.NET": { mono: "VB", color: "#945DB7" }, "API REST": { mono: "{ }", color: "#6BA539" },
  Microservices: { mono: "µs", color: "#7D8CFF" }, "SQL Tuning": { mono: "Tn", color: "#C74634" }, "Agile/Scrum": { mono: "Ag", color: "#0F9D58" }, Merise: { mono: "Me", color: "#8A8F99" },
};
const BY_NAME = Object.fromEntries(TECH.map((x) => [x.name, x]));

const infoOf = (name) => BY_NAME[name] || EXTRA[name] || { mono: name.slice(0, 2) };
// Couleur de marque (les logos presque noirs prennent la couleur du texte pour rester visibles en mode sombre).
const colorOf = (name) => {
  const x = infoOf(name), c = x.icon ? "#" + x.icon.hex : x.color || "#8A8F99";
  return isDark(c) ? "var(--ink)" : c;
};

function Logo({ name }) {
  const x = infoOf(name);
  if (x.icon) return <span className="sk-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d={x.icon.path} /></svg></span>;
  return <span className="sk-ico mono" aria-hidden="true">{x.mono}</span>;
}

// Compétences groupées comme sur le CV, avec les logos officiels.
export default function Skills() {
  const { t, p } = useT();
  return (
    <section id="competences" className="sx">
      <div className="wrap sx-split">
        <div className="sx-side"><SectionHead title={t("skills.title")} lead={t("skills.lead")} /></div>
        <div className="sk">
          {STACK.map(([cat, items], i) => (
            <Reveal key={i} delay={i * 0.04} className="sk-row">
              <h3>{p(cat)}</h3>
              <ul>{items.map((name) => <li key={name} style={{ "--c": colorOf(name) }}><Logo name={name} /><span>{name}</span></li>)}</ul>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
