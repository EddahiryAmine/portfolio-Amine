import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useInView } from "../../hooks/useInView.js";
import { useT } from "../../i18n/lang.jsx";
import { requestFx, trackScroll } from "../../lib/scrollfx.js";
import { SCENES } from "./Scenes.jsx";
import { END_TIME, SKY, fmtMin, gap, toMin } from "./stops.js";
import "../../styles/journey.css";

// Le voyage : un chemin relie les arrêts et se trace au fil du défilement, un point lumineux avance dessus,
// une horloge suit l'heure de la journée et le ciel change de couleur d'un arrêt à l'autre.
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const PAL = Object.fromEntries(Object.entries(SKY).map(([k, s]) => [k, { ...s, top: hex(s.top), bot: hex(s.bot), glow: hex(s.glow) }]));
const mix = (a, b, t) => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t));
const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
const smooth = (t) => t * t * (3 - 2 * t);
const lighten = (h) => rgb(mix(hex(h), [255, 255, 255], 0.35));

// Tracé : descend au centre, glisse vers le couloir de gauche ou de droite à chaque arrêt, revient au centre à l'arrivée.
function routeFor({ w, h, lane, mobile, chs, trs }) {
  const X = (i) => (mobile || i % 2 === 0 ? lane : w - lane);
  const cx = mobile ? lane : w / 2;
  const pts = [[cx, 0], [cx, trs[0]]];
  chs.forEach((c, i) => pts.push([X(i), c.top], [X(i), c.bot]));
  pts.push([cx, trs[trs.length - 1]], [cx, h]);
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let k = 1; k < pts.length; k++) {
    const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
    if (Math.abs(x1 - x0) < 1) d += `L${x1} ${y1}`;
    else { const m = (y0 + y1) / 2; d += `C${x0} ${m} ${x1} ${m} ${x1} ${y1}`; }
  }
  return d;
}

// Abscisse du tracé à une hauteur donnée (le tracé ne remonte jamais : recherche dichotomique).
function xAt({ xs, ys, N }, y) {
  let lo = 0, hi = N;
  while (lo < hi) { const m = (lo + hi) >> 1; if (ys[m] < y) lo = m + 1; else hi = m; }
  if (lo === 0) return xs[0];
  const t = (y - ys[lo - 1]) / Math.max(1e-6, ys[lo] - ys[lo - 1]);
  return xs[lo - 1] + (xs[lo] - xs[lo - 1]) * Math.min(1, Math.max(0, t));
}

function Chapter({ stop, i, n, onOpen }) {
  const { p, lang } = useT();
  const Scene = SCENES[stop.scene];
  const [ref, seen] = useInView(0.3);
  const words = p(stop.title).split(" ");
  return (
    <section id={"arret-" + stop.id} className={"jn-ch s-" + stop.id + (i % 2 ? " r" : " l")} style={{ "--c": SKY[stop.id].glow }} aria-labelledby={"jn-t-" + stop.id}>
      <span className="jn-stop" aria-hidden="true"><i /></span>
      <header ref={ref} className={"jn-h jn-w" + (seen ? " in" : "")}>
        <p className="jn-k"><span>{lang === "en" ? `Stop ${i + 1} of ${n}` : `Arrêt ${i + 1} sur ${n}`}</span><span>{stop.photos.length} photos</span></p>
        <span className="jn-time" aria-hidden="true">{stop.time}</span>
        <h2 id={"jn-t-" + stop.id}>
          <span className="jn-sr">{stop.time}, </span>
          {words.map((w, k) => <Fragment key={k}>{k > 0 && " "}<span className="w"><span style={{ "--k": k }}>{w}</span></span></Fragment>)}
        </h2>
        <p className="jn-line">{p(stop.line)}</p>
      </header>
      <Scene stop={stop} onOpen={onOpen} />
    </section>
  );
}

const Transit = ({ text, kind = "" }) => <div className={"jn-tr " + kind}><span className="jn-pill">{text}</span></div>;

export default function Journey({ stops, onOpen, sky }) {
  const { p, lang } = useT();
  const en = lang === "en";
  const root = useRef(null), clip = useRef(null), drawn = useRef(null), line = useRef(null), dot = useRef(null);
  const hud = useRef(null), hudT = useRef(null), hudN = useRef(null), hudD = useRef(null);
  const [geo, setGeo] = useState(null);
  const geoRef = useRef(null), samples = useRef(null), last = useRef({});
  const names = useRef([]);
  names.current = stops.map((s) => p(s.title));
  geoRef.current = geo;

  // Mesure des arrêts (au montage, au redimensionnement et quand la hauteur du voyage change).
  useEffect(() => {
    const el = root.current;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const w = el.clientWidth, h = el.offsetHeight, mobile = w < 760;
      const head = el.querySelector(".jn-h");
      const left = head ? head.getBoundingClientRect().left - el.getBoundingClientRect().left : 60;
      const lane = mobile ? 20 : Math.max(24, Math.round(left - 46));
      const chs = [...el.querySelectorAll(":scope > .jn-ch")].map((c) => ({ top: c.offsetTop, bot: c.offsetTop + c.offsetHeight }));
      const trs = [...el.querySelectorAll(":scope > .jn-tr")].map((t) => t.offsetTop + t.offsetHeight / 2);
      const key = [w, h, lane, ...chs.flatMap((c) => [c.top, c.bot])].join(",");
      setGeo((g) => (g && g.key === key ? g : { key, w, h, lane, mobile, chs, trs }));
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(measure); };
    queue();
    const ro = new ResizeObserver(queue);
    ro.observe(el);
    document.fonts?.ready.then(queue);
    return () => { ro.disconnect(); cancelAnimationFrame(raf); };
  }, [stops]);

  const d = useMemo(() => (geo ? routeFor(geo) : ""), [geo]);

  // Échantillonne le tracé une fois par mise en page (position du point lumineux à chaque hauteur).
  useLayoutEffect(() => {
    if (!geo || !line.current) return;
    const path = line.current, L = path.getTotalLength();
    const N = Math.min(2400, Math.max(120, Math.ceil(L / 8)));
    const xs = new Float32Array(N + 1), ys = new Float32Array(N + 1);
    for (let k = 0; k <= N; k++) { const pt = path.getPointAtLength((k / N) * L); xs[k] = pt.x; ys[k] = pt.y; }
    samples.current = { xs, ys, N };
    last.current = {};
    requestFx();
  }, [geo]);

  useEffect(() => { last.current.cur = undefined; requestFx(); }, [lang]);

  // Une seule fonction par image de défilement : tracé, point, arrêts, horloge, ciel.
  useEffect(() => {
    const el = root.current;
    const mins = [];
    stops.forEach((s, i) => { let m = toMin(s.time); while (i && m < mins[i - 1]) m += 1440; mins.push(m); });
    let endM = toMin(END_TIME);
    while (endM < mins[mins.length - 1]) endM += 1440;
    const sections = [...el.querySelectorAll(":scope > .jn-ch")];
    const dots = [...hudD.current.children];

    return trackScroll(el, (r, vh) => {
      const g = geoRef.current, sm = samples.current, S = last.current;
      if (!g || !sm) return;
      const y = vh * 0.56 - r.top;
      const yy = Math.max(0, Math.min(g.h, y));

      // Tracé dévoilé jusqu'au point, qui suit le chemin. Deux calques décalés en sens inverse :
      // la fenêtre descend, le tracé reste en place, et rien n'est repeint pendant le défilement.
      const hy = Math.round(yy), key = hy + "/" + g.h;
      if (S.hy !== key) {
        S.hy = key;
        clip.current.style.transform = `translate3d(0,${hy - g.h}px,0)`;
        drawn.current.style.transform = `translate3d(0,${g.h - hy}px,0)`;
      }
      dot.current.style.transform = `translate3d(${xAt(sm, yy).toFixed(1)}px,${yy.toFixed(1)}px,0)`;

      // Arrêt en cours.
      let cur = -1;
      for (let i = 0; i < g.chs.length; i++) if (y >= g.chs[i].top) cur = i;
      if (cur !== S.cur) {
        S.cur = cur;
        sections.forEach((s, i) => s.classList.toggle("on", i <= cur));
        dots.forEach((b, i) => b.classList.toggle("on", i <= cur));
        hudN.current.textContent = names.current[Math.max(0, cur)] || "";
      }

      // Horloge : l'heure avance entre deux arrêts, jusqu'à l'arrivée après minuit.
      let m = mins[0];
      if (cur >= 0) {
        const a = g.chs[cur].top, b = cur < g.chs.length - 1 ? g.chs[cur + 1].top : g.h;
        const mb = cur < g.chs.length - 1 ? mins[cur + 1] : endM;
        m = mins[cur] + (mb - mins[cur]) * Math.min(1, Math.max(0, (y - a) / Math.max(1, b - a)));
      }
      const txt = fmtMin(m);
      if (S.txt !== txt) { S.txt = txt; hudT.current.textContent = txt; }
      const on = y > g.trs[0] && y < g.trs[g.trs.length - 1] + vh * 0.1;
      if (S.on !== on) { S.on = on; hud.current.classList.toggle("on", on); }

      // Ciel : chaque arrêt a sa lumière ; le passage se fait dans l'entre-deux (transition douce).
      const keys = S.keys || (S.keys = [{ y: 0, s: PAL.start }, ...g.chs.flatMap((c, i) => [{ y: c.top, s: PAL[stops[i].id] }, { y: c.bot, s: PAL[stops[i].id] }]), { y: g.h, s: PAL.end }]);
      let k = 0;
      while (k < keys.length - 1 && y >= keys[k + 1].y) k++;
      const A = keys[k].s, B = keys[Math.min(k + 1, keys.length - 1)].s;
      const t = k >= keys.length - 1 || y <= keys[0].y ? (y <= keys[0].y ? 0 : 1) : smooth(Math.min(1, Math.max(0, (y - keys[k].y) / Math.max(1, keys[k + 1].y - keys[k].y))));
      const glow = mix(A.glow, B.glow, t);
      const vars = {
        "--sk-top": rgb(mix(A.top, B.top, t)), "--sk-bot": rgb(mix(A.bot, B.bot, t)), "--sk-glow": rgb(glow),
        "--sun": (A.sun + (B.sun - A.sun) * t).toFixed(3), "--stars": (A.stars + (B.stars - A.stars) * t).toFixed(3),
      };
      const or = stops.findIndex((s) => s.id === "or");
      if (or >= 0) {
        // Le soleil descend pendant l'heure dorée et passe sous l'horizon avant l'arrêt suivant.
        const a = g.chs[or].top, b = or < g.chs.length - 1 ? g.chs[or + 1].top : g.h;
        vars["--sun-y"] = (14 + 100 * Math.min(1, Math.max(0, (y - a) / Math.max(1, b - a)))).toFixed(1) + "vh";
      }
      const sig = Object.values(vars).join("|");
      if (S.sig !== sig && sky.current) {
        S.sig = sig;
        for (const [name, v] of Object.entries(vars)) sky.current.style.setProperty(name, v);
        hud.current.style.setProperty("--hc", rgb(glow));
        dot.current.style.setProperty("--hc", rgb(glow));
      }
    });
  }, [stops, sky]);

  return (
    <div className="jn" ref={root} style={geo ? { "--lane": geo.lane + "px" } : undefined}>
      {geo && (
        <>
          <svg className="jn-route" width={geo.w} height={geo.h} aria-hidden="true"><path className="jn-base" d={d} /></svg>
          <div className="jn-drawn" ref={clip} style={{ height: geo.h }} aria-hidden="true">
            <svg className="jn-route" width={geo.w} height={geo.h} ref={drawn}>
              <defs>
                <linearGradient id="jn-grad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={geo.h}>
                  <stop offset="0" stopColor={lighten(SKY.start.glow)} />
                  {geo.chs.map((c, i) => <stop key={i} offset={(c.top / geo.h).toFixed(4)} stopColor={lighten(SKY[stops[i].id].glow)} />)}
                  <stop offset="1" stopColor={lighten(SKY.end.glow)} />
                </linearGradient>
              </defs>
              <path className="jn-glow" d={d} />
              <path className="jn-line" d={d} ref={line} />
            </svg>
          </div>
          <span className="jn-dot" ref={dot} aria-hidden="true"><i /></span>
        </>
      )}
      <Transit kind="first" text={en ? `Departing at ${stops[0].time}` : `Départ à ${stops[0].time}`} />
      {stops.map((s, i) => (
        <Fragment key={s.id}>
          <Chapter stop={s} i={i} n={stops.length} onOpen={onOpen} />
          {i < stops.length - 1 && <Transit text={`${gap(s.time, stops[i + 1].time)} ${en ? "later" : "plus tard"}`} />}
        </Fragment>
      ))}
      <Transit kind="last" text={en ? `Arriving at ${END_TIME}` : `Arrivée à ${END_TIME}`} />
      <div className="jn-hud" ref={hud} aria-hidden="true">
        <span className="jn-hud-t" ref={hudT}>{stops[0].time}</span>
        <span className="jn-hud-n" ref={hudN}>{names.current[0]}</span>
        <span className="jn-hud-d" ref={hudD}>{stops.map((s) => <i key={s.id} />)}</span>
      </div>
    </div>
  );
}
