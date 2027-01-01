import Icon from "../Icons.jsx";
import SpotifyEmbed from "../SpotifyEmbed.jsx";
import { useInView } from "../../hooks/useInView.js";
import { PROFILE } from "../../data/content.js";
import { useT } from "../../i18n/lang.jsx";
import { gap } from "./stops.js";

// Arrivée : le billet du voyage se fait composter, puis la bande-son, Instagram et le photographe.
export default function Terminus({ stops, total, count, all, onReplay, onStory, onAll, portraits }) {
  const { t, p, lang } = useT();
  const en = lang === "en";
  const [ref, seen] = useInView(0.45);
  const first = stops[0], last = stops[stops.length - 1];
  const today = new Intl.DateTimeFormat(en ? "en-GB" : "fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(new Date());
  const [me1, me2, me3] = portraits;

  return (
    <section className="tm" id="terminus" aria-labelledby="tm-t">
      <div className="tm-in jn-w">
        <h2 id="tm-t" className="tm-t">{en ? "Last stop." : "Terminus."}</h2>
        <p className="tm-s">{en ? "Thanks for coming along." : "Merci d’avoir fait le trajet avec moi."}</p>

        <div ref={ref} className={"tk" + (seen ? " in" : "")}>
          <div className="tk-main">
            <div className="tk-head"><span>{en ? "One-way ticket" : "Billet aller simple"}</span><span>{today}</span></div>
            <div className="tk-route">
              <span><small>{first.time}</small><b>{p(first.title)}</b></span>
              <svg className="tk-arrow" viewBox="0 0 120 12" preserveAspectRatio="none" aria-hidden="true"><path d="M0 6h116M110 1l6 5-6 5" /></svg>
              <span className="end"><small>{last.time}</small><b>{p(last.title)}</b></span>
            </div>
            <dl className="tk-data">
              <div><dt>{en ? "Passenger" : "Passager"}</dt><dd>{en ? "You" : "Vous"}</dd></div>
              <div><dt>{en ? "Stops" : "Arrêts"}</dt><dd>{stops.length}</dd></div>
              <div><dt>Photos</dt><dd>{total}</dd></div>
              <div><dt>{en ? "Duration" : "Durée"}</dt><dd>{gap(first.time, last.time)}</dd></div>
            </dl>
          </div>
          <div className="tk-stub" aria-hidden="true">
            <span className="tk-code">CASA</span>
            <span className="tk-bars" />
            <span className="tk-stamp">{en ? "Arrived" : "Arrivée"}<small>{today}</small></span>
          </div>
        </div>

        <div className="tm-actions">
          <button className="tm-btn solid" onClick={onReplay}>
            <Icon name="refresh" size={16} />{en ? "Take the trip again" : "Refaire le voyage"}
          </button>
          <button className="tm-btn" onClick={onStory}><Icon name="play" size={14} />{en ? "My photo story" : "Ma story photo"}</button>
          <button className="tm-btn" onClick={onAll} aria-expanded={all}><Icon name="grid" size={16} />{en ? `All ${count} photos` : `Les ${count} photos`}</button>
        </div>

        <div className="tm-me">
          <div className="tm-pics">
            <img className="p1" src={me1} alt={t("perso.alt1")} loading="lazy" />
            <img className="p2" src={me2} alt={t("perso.alt2")} loading="lazy" />
            <img className="p3" src={me3} alt={t("perso.alt3")} loading="lazy" />
          </div>
          <div className="tm-side">
            <h3>{en ? "Behind the lens" : "Derrière l’objectif"}</h3>
            <p>{en ? "That’s me. If one of these photos speaks to you, say hi on Instagram." : "C’est moi. Si une de ces photos vous parle, écrivez-moi sur Instagram."}</p>
            <div className="sound" id="bande-son">
              <small>{t("perso.sound")}</small>
              <SpotifyEmbed height={152} />
            </div>
            <a className="insta" href={PROFILE.instagram} target="_blank" rel="noopener noreferrer">
              <span className="ring"><Icon name="insta" size={22} /></span>
              <span><b>{PROFILE.handle}</b><small>{t("perso.insta")}</small></span>
              <Icon name="arrow" size={18} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
