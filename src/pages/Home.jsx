import { lazy, Suspense, useEffect } from "react";
import Icon from "../components/Icons.jsx";
import Nav from "../components/Nav.jsx";
import Hero from "../components/Hero.jsx";
import About from "../sections/About.jsx";
import Contact from "../sections/Contact.jsx";
import Credentials from "../sections/Credentials.jsx";
import Experience from "../sections/Experience.jsx";
import Projects from "../sections/Projects.jsx";
import { PROFILE } from "../data/content.js";
import { useT } from "../i18n/lang.jsx";

// Sections plus bas dans la page : chargées à part (premier affichage plus léger), préchargées dès que le navigateur est libre.
const loaders = {
  Skills: () => import("../sections/Skills.jsx"), Testimonials: () => import("../sections/Testimonials.jsx"),
  CvSection: () => import("../sections/CvSection.jsx"), Ask: () => import("../sections/Ask.jsx"),
};
const Skills = lazy(loaders.Skills), Testimonials = lazy(loaders.Testimonials), CvSection = lazy(loaders.CvSection), Ask = lazy(loaders.Ask);
// Emplacement réservé (garde l'ancre de navigation) le temps que la section arrive.
const Lz = ({ id, h = 600, children }) => <Suspense fallback={<section id={id} style={{ minHeight: h }} aria-hidden="true" />}>{children}</Suspense>;

// Commit et date du déploiement (injectés par vite.config.js).
const BUILD = typeof __BUILD__ !== "undefined" ? __BUILD__ : null;

function Footer({ onSwitch }) {
  const { t, lang } = useT();
  const en = lang === "en";
  const day = BUILD && new Intl.DateTimeFormat(en ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(new Date(BUILD.at));
  return (
    <footer className="fx">
      <div className="wrap fx-in">
        <span className="fx-c">
          <span>© {new Date().getFullYear()} {PROFILE.name}</span>
          {BUILD?.sha && (
            <span className="fx-build">
              <i aria-hidden="true" />
              {en ? "Deployed on" : "Mis en ligne le"} {day}, commit{" "}
              {BUILD.url ? <a href={BUILD.url} target="_blank" rel="noopener noreferrer">{BUILD.sha}</a> : <code>{BUILD.sha}</code>}
            </span>
          )}
        </span>
        <nav className="fx-links" aria-label={lang === "en" ? "Profiles" : "Profils"}>
          <a href={PROFILE.linkedin} target="_blank" rel="noopener noreferrer"><Icon name="linkedin" size={16} />LinkedIn</a>
          <a href={PROFILE.github} target="_blank" rel="noopener noreferrer"><Icon name="github" size={16} />GitHub</a>
          <a href={PROFILE.instagram} target="_blank" rel="noopener noreferrer"><Icon name="insta" size={16} />Instagram</a>
        </nav>
        <button className="fx-side" onClick={onSwitch}>{t("hero.perso")}<Icon name="swap" size={14} /></button>
      </div>
    </footer>
  );
}

export default function Home({ ready, onSwitch, theme, onTheme, onPalette }) {
  useEffect(() => {
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1200));
    idle(() => Object.values(loaders).forEach((l) => l()));
  }, []);
  return (
    <main className={"pro" + (ready ? " go" : "")}>
      <Nav theme={theme} onTheme={onTheme} onSwitch={onSwitch} onPalette={onPalette} />
      <Hero ready={ready} onSwitch={onSwitch} />
      <About />
      <Experience />
      <Projects />
      <Lz id="competences" h={900}><Skills /></Lz>
      <Credentials />
      <Lz id="recos" h={600}><Testimonials /></Lz>
      <Lz id="cv" h={700}><CvSection /></Lz>
      <Lz id="ask" h={800}><Ask /></Lz>
      <Contact />
      <Footer onSwitch={onSwitch} />
    </main>
  );
}
