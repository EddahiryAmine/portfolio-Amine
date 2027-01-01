import { useState } from "react";
import Icon from "../components/Icons.jsx";
import Modal from "../components/Modal.jsx";
import Reveal from "../components/Reveal.jsx";
import SectionHead from "../components/SectionHead.jsx";
import { useT } from "../i18n/lang.jsx";
import { cvName, cvOf } from "../lib/cv.js";

const fmt = (d, lang) => (d ? new Date(d + "T12:00:00").toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "");

// CV : deux feuilles (français et anglais), celle de la langue du site au-dessus. Remplaçable depuis /admin.
export default function CvSection() {
  const { t, lang } = useT();
  const other = lang === "en" ? "fr" : "en";
  const [zoom, setZoom] = useState(false);
  const cur = cvOf(lang), alt = cvOf(other);
  return (
    <section id="cv" className="sx">
      <div className="wrap cvx">
        <div className="cvx-l">
          <SectionHead title={t("cv.title")} lead={t("cv.lead")} />
          <Reveal delay={0.15} className="cvx-btns">
            <a className="hx-btn solid" href={cur.pdf} download={cvName(lang)}><Icon name="download" size={16} />{t("cv.download")}</a>
            <a className="hx-btn ghost" href={alt.pdf} download={cvName(other)}><Icon name="globe" size={15} />{t("cv.other")}</a>
          </Reveal>
          <Reveal delay={0.2}><p className="cvx-note">{t("cv.updated", { d: fmt(cur.updated, lang) })}</p></Reveal>
        </div>

        <Reveal delay={0.1} className="cvx-r">
          <button className="cvx-stack" onClick={() => setZoom(true)} aria-label={t("cv.zoom")}>
            {alt.preview && <img className="cvx-sheet back" src={alt.preview} alt="" loading="lazy" />}
            <img className="cvx-sheet front" src={cur.preview} alt={t("cv.alt")} loading="lazy" />
            <span className="cvx-hint"><Icon name="expand" size={15} />{t("cv.preview")}</span>
          </button>
        </Reveal>
      </div>

      {zoom && (
        <Modal title={t("cv.title")} onClose={() => setZoom(false)}>
          <div className="cv-zoom">
            <img src={cur.preview} alt={t("cv.alt")} />
            <div className="cv-zoom-b">
              <a className="btn solid" href={cur.pdf} download={cvName(lang)}><Icon name="download" size={18} />{t("cv.dl")}</a>
              <a className="btn ghost" href={cur.pdf} target="_blank" rel="noopener">{t("cv.open")}<Icon name="arrow" size={16} /></a>
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}
