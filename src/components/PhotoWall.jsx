import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Icon from "./Icons.jsx";
import { TAG_LABELS } from "../data/photos.js";
import { useT } from "../i18n/lang.jsx";

// Galerie façon plateforme photo : en-tête avec statistiques, « Dernières publications »,
// barre d'outils collante (séries + tri + vue), mur en rangées justifiées, chargement progressif.
// Une photo ajoutée depuis /admin apparaît automatiquement en tête avec le badge « Nouveau ».
const PAGE = 24;
const GAP = 8;

// Rangées justifiées : chaque rangée remplit toute la largeur en respectant le format des photos.
function justify(list, width, target) {
  const rows = [];
  let row = [], sum = 0;
  for (const ph of list) {
    row.push(ph); sum += ph.ratio;
    const h = (width - GAP * (row.length - 1)) / sum;
    if (h <= target) { rows.push({ items: row, h }); row = []; sum = 0; }
  }
  if (row.length) rows.push({ items: row, h: Math.min(target, (width - GAP * (row.length - 1)) / sum), last: true });
  return rows;
}

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

export default function PhotoWall({ photos, onOpen, renderExpo }) {
  const { t, p, lang } = useT();
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("recent"); // "recent" | "random"
  const [order, setOrder] = useState(null); // ordre aléatoire figé
  const [view, setView] = useState("wall"); // "wall" | "expo"
  const [limit, setLimit] = useState(PAGE);
  const [width, setWidth] = useState(0);
  const box = useRef(null), sentinel = useRef(null), top = useRef(null);

  // Séries (tags) avec leur nombre de photos
  const series = useMemo(() => {
    const c = {};
    photos.forEach((ph) => ph.tags.forEach((x) => (c[x] = (c[x] || 0) + 1)));
    return Object.keys(TAG_LABELS).filter((k) => c[k]).map((k) => [k, c[k]]);
  }, [photos]);
  const fresh = photos.filter((ph) => ph.isNew);
  const latest = photos.reduce((m, ph) => Math.max(m, ph.added), 0);

  const list = useMemo(() => {
    const base = sort === "random" && order ? order : photos;
    return filter === "all" ? base : base.filter((ph) => ph.tags.includes(filter));
  }, [photos, filter, sort, order]);
  const shown = list.slice(0, limit);

  useEffect(() => { setLimit(PAGE); }, [filter, sort, order]);

  // Largeur du mur (recalcul au redimensionnement)
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [view]);

  // Chargement automatique de la suite en arrivant en bas
  useEffect(() => {
    const el = sentinel.current; if (!el || limit >= list.length) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setLimit((l) => l + PAGE), { rootMargin: "600px" });
    io.observe(el);
    return () => io.disconnect();
  }, [limit, list.length, view]);

  const target = width >= 1100 ? 330 : width >= 700 ? 250 : 168;
  const rows = width ? justify(shown, width, target) : [];
  const open = (ph) => onOpen(list, list.indexOf(ph));
  const pick = (k) => { setFilter(k); top.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const rel = latest ? new Intl.RelativeTimeFormat(lang, { numeric: "auto" }).format(-Math.max(0, Math.round((Date.now() - latest) / 864e5)), "day") : "";

  return (
    <section className="pw wrap" aria-label={t("wall.title")}>
      {/* En-tête de la galerie */}
      <header className="pw-head">
        <div>
          <p className="pw-kick">{t("wall.kicker")}</p>
          <h2>{t("perso.photos")}</h2>
        </div>
        <dl className="pw-stats">
          <div><dt>{photos.length}</dt><dd>{t("wall.photos")}</dd></div>
          <div><dt>{series.length}</dt><dd>{t("wall.series")}</dd></div>
          {fresh.length > 0 && <div><dt>+{fresh.length}</dt><dd>{t("wall.fresh")}</dd></div>}
          {rel && <div className="pw-last"><dt><Icon name="clock" size={15} /></dt><dd>{t("wall.latest", { x: rel })}</dd></div>}
        </dl>
      </header>

      {/* Dernières publications */}
      {fresh.length >= 3 && (
        <div className="pw-feat">
          <p className="pw-label"><span className="pw-dot" />{t("wall.featured")}</p>
          <div className="pw-feat-grid">
            {fresh.slice(0, 5).map((ph, i) => (
              <button key={ph.key} className={"pw-f pw-f" + i} onClick={() => onOpen(photos, photos.indexOf(ph))} aria-label={t("perso.open", { x: p(ph.title) })}>
                <img src={ph.src} alt="" loading={i ? "lazy" : "eager"} />
                <span className="pw-cap"><b>{p(ph.title)}</b><small>{ph.tags.map((x) => p(TAG_LABELS[x])).join(" · ")}</small></span>
                <span className="pw-new">{t("wall.new")}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Barre d'outils collante */}
      <div className="pw-bar" ref={top}>
        <div className="pw-chips" role="tablist" aria-label={t("perso.filter")}>
          <button role="tab" aria-selected={filter === "all"} className={filter === "all" ? "on" : ""} onClick={() => pick("all")}>
            {t("perso.all")}<span>{photos.length}</span>
          </button>
          {series.map(([k, n]) => (
            <button key={k} role="tab" aria-selected={filter === k} className={filter === k ? "on" : ""} onClick={() => pick(k)}>
              {p(TAG_LABELS[k])}<span>{n}</span>
            </button>
          ))}
        </div>
        <div className="pw-tools">
          <div className="pw-seg" role="group" aria-label={t("wall.sort")}>
            <button className={sort === "recent" ? "on" : ""} onClick={() => setSort("recent")}><Icon name="clock" size={14} />{t("wall.recent")}</button>
            <button className={sort === "random" ? "on" : ""} onClick={() => { setOrder(shuffle(photos)); setSort("random"); }}><Icon name="shuffle" size={14} />{t("wall.random")}</button>
          </div>
          <div className="pw-seg" role="tablist" aria-label={t("perso.view")}>
            <button role="tab" aria-selected={view === "wall"} className={view === "wall" ? "on" : ""} onClick={() => setView("wall")}><Icon name="grid" size={14} />{t("perso.grid")}</button>
            <button role="tab" aria-selected={view === "expo"} className={view === "expo" ? "on" : ""} onClick={() => setView("expo")}><Icon name="frame" size={14} />{t("perso.expo")}</button>
          </div>
        </div>
      </div>

      {view === "expo" ? renderExpo(list) : (
        <>
          <div ref={box} className="pw-measure">
          <div className="pw-wall" key={filter + sort + (order ? order.map((o) => o.key[0]).join("").slice(0, 8) : "")}>
            {rows.map((r, ri) => (
              <div className={"pw-row" + (r.last ? " last" : "")} key={ri} style={{ height: r.h }}>
                {r.items.map((ph, i) => (
                  <button key={ph.key} className="pw-item" style={{ width: r.h * ph.ratio, "--d": `${(i % 6) * 0.05}s` }}
                    onClick={() => open(ph)} aria-label={t("perso.open", { x: p(ph.title) })}>
                    <img src={ph.src} alt={p(ph.title)} loading="lazy" decoding="async" onLoad={(e) => e.currentTarget.parentElement.classList.add("ok")} />
                    {ph.isNew && <span className="pw-new">{t("wall.new")}</span>}
                    <span className="pw-cap"><b>{p(ph.title)}</b><small>{ph.tags.map((x) => p(TAG_LABELS[x])).join(" · ")}</small></span>
                    <span className="pw-zoom" aria-hidden="true"><Icon name="expand" size={16} /></span>
                  </button>
                ))}
              </div>
            ))}
          </div>
          </div>
          <div ref={sentinel} className="pw-foot">
            <span>{t("wall.shown", { a: Math.min(limit, list.length), n: list.length })}</span>
            {limit < list.length && <button onClick={() => setLimit((l) => l + PAGE)}>{t("wall.more")}</button>}
          </div>
        </>
      )}
    </section>
  );
}
