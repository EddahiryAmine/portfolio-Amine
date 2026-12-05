import Icon from "../components/Icons.jsx";
import Reveal from "../components/Reveal.jsx";
import SplitTitle from "../components/SplitTitle.jsx";
import { useReviews } from "../hooks/useFeedback.js";
import { useT } from "../i18n/lang.jsx";

// Une carte d'avis (réutilisée sur la page #avis).
export function ReviewCard({ q }) {
  const { t, p, lang } = useT();
  const name = q.name || t("fb.anon");
  const initials = q.name ? q.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase() : "?";
  const date = q.date ? new Date(q.date).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "";
  return (
    <figure className="rv-card">
      <span className="rv-stars" aria-label={`${q.rating || 5}/5`}>{"★★★★★".slice(0, q.rating || 5)}<i>{"★★★★★".slice(q.rating || 5)}</i></span>
      <blockquote>{p(q.quote)}</blockquote>
      <figcaption>
        <span className="rv-av">{initials}</span>
        <span><b>{name}</b><small>{[p(q.role), date].filter(Boolean).join(" · ")}</small></span>
        {q.relation && <em>{t("fb.rel." + q.relation)}</em>}
        {q.linkedin && <a href={q.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><Icon name="linkedin" size={16} /></a>}
      </figcaption>
    </figure>
  );
}

// Section d'accueil : défilé d'avis s'il y en a, sinon une invitation à en laisser un.
export default function Testimonials() {
  const { t } = useT();
  const { reviews } = useReviews();
  const n = reviews.length;
  return (
    <section id="recos" style={{ paddingTop: 0 }}>
      <div className="wrap">
        <SplitTitle>{t("reco.title")}</SplitTitle>
      </div>
      {n > 0 ? (
        <div className="rv-marquee" aria-label={t("reco.title")}>
          <div className={"rv-track" + (n < 3 ? " still" : "")}>{(n < 3 ? reviews : [...reviews, ...reviews]).map((q, i) => <ReviewCard key={(q.id || q.name) + i} q={q} />)}</div>
        </div>
      ) : null}
      <div className="wrap">
        <Reveal className={"rv-invite" + (n ? " small" : "")}>
          <span className="rv-bubbles" aria-hidden="true"><i><Icon name="chat" size={16} /></i><i>★</i><i><Icon name="user" size={16} /></i></span>
          <span className="rv-invite-t">
            <b>{t("reco.inviteT")}</b>
            <small>{t("reco.invite")}</small>
          </span>
          <a className="ios-btn primary" href="#avis">{t("reco.cta")}</a>
        </Reveal>
      </div>
    </section>
  );
}
