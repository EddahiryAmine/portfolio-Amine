import { useEffect, useRef, useState } from "react";
import { useInView } from "../../hooks/useInView.js";
import { reducedMotion } from "../../hooks/useReducedMotion.js";
import { useT } from "../../i18n/lang.jsx";
import { clamp01, trackScroll } from "../../lib/scrollfx.js";

// Une photo du voyage : apparaît à l'entrée dans l'écran, s'ouvre dans la visionneuse au clic.
function Shot({ ph, onOpen, className = "", style, sizes = "(max-width: 760px) 92vw, 50vw", caption = true }) {
  const { p } = useT();
  const [ref, seen] = useInView(0.12);
  const title = p(ph.title);
  return (
    <figure ref={ref} className={"sh " + className + (seen ? " in" : "")} style={{ "--ar": ph.ratio, ...style }}>
      <button className="sh-b" onClick={onOpen}>
        <img src={ph.md} srcSet={ph.thumb !== ph.md ? `${ph.thumb} 480w, ${ph.md} 1080w` : undefined} sizes={sizes} alt={title} loading="lazy" decoding="async" />
      </button>
      {caption && <figcaption>{title}</figcaption>}
    </figure>
  );
}

// Progression (0 à 1) d'une section épinglée : 0 quand elle touche le haut de l'écran, 1 quand elle le quitte.
const pinProgress = (r, vh) => clamp01(-r.top / Math.max(1, r.height - vh));

// Le port : collage en décalé, chaque photo défile à sa propre vitesse (parallaxe).
const SPEEDS = [-0.55, 0.45, -0.3, 0.7, -0.45, 0.3];
function Collage({ stop, onOpen }) {
  const ref = useRef(null);
  useEffect(() => {
    if (reducedMotion()) return;
    return trackScroll(ref.current, (r, vh, el) => el.style.setProperty("--pp", ((vh / 2 - (r.top + r.height / 2)) / vh).toFixed(4)));
  }, []);
  return (
    <div className="sc-collage jn-w" ref={ref}>
      {stop.photos.map((ph, k) => (
        <Shot key={ph.key} ph={ph} className={"c" + (k % 6)} style={{ "--sp": SPEEDS[k % 6], "--d": (k % 2) * 0.12 + "s" }} onOpen={() => onOpen(stop.start + k)} />
      ))}
    </div>
  );
}

// La ville : la section s'épingle et les photos défilent à l'horizontale, comme vues depuis le tram.
function Rail({ stop, onOpen }) {
  const { lang } = useT();
  const outer = useRef(null), track = useRef(null), count = useRef(null);
  const [dist, setDist] = useState(0);
  const still = reducedMotion();
  const n = stop.photos.length;
  const pad = (v) => String(v).padStart(2, "0");

  useEffect(() => {
    if (still) return;
    const measure = () => setDist(Math.max(0, track.current.scrollWidth - innerWidth));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track.current);
    addEventListener("resize", measure);
    return () => { ro.disconnect(); removeEventListener("resize", measure); };
  }, [still]);

  useEffect(() => {
    if (still || !dist) return;
    let last = 0;
    return trackScroll(outer.current, (r, vh, el) => {
      const p = pinProgress(r, vh);
      track.current.style.transform = `translate3d(${(-p * dist).toFixed(1)}px,0,0)`;
      el.style.setProperty("--rp", p.toFixed(4));
      const k = Math.min(n, 1 + Math.floor(p * n));
      if (k !== last) { count.current.textContent = pad(k); last = k; }
    });
  }, [dist, still, n]);

  return (
    <div className={"sc-rail" + (still ? " still" : "")} ref={outer} style={still || !dist ? undefined : { height: `calc(100vh + ${Math.round(dist * 0.6)}px)` }}>
      <div className="sc-rail-pin">
        <div className="sc-rail-bar jn-w" aria-hidden="true">
          <span><b ref={count}>01</b> / {pad(n)}</span>
          <i><b /></i>
          <span>{lang === "en" ? "Keep scrolling" : "Continuez à descendre"}</span>
        </div>
        <div className="sc-rail-track" ref={track}>
          {stop.photos.map((ph, k) => (
            <Shot key={ph.key} ph={ph} sizes="(max-width: 760px) 90vw, 60vw" onOpen={() => onOpen(stop.start + k)} />
          ))}
        </div>
      </div>
    </div>
  );
}

// Noir et blanc : on entre dans une photo plein écran, puis on recule pour découvrir les autres tirages.
function Zoom({ stop, onOpen }) {
  const outer = useRef(null), pin = useRef(null), hero = useRef(null);
  const still = reducedMotion();
  // La photo la plus panoramique ouvre la scène, les autres se rangent de chaque côté.
  const order = stop.photos.map((ph, k) => ({ ph, k }));
  const h = order.reduce((best, x) => (x.ph.ratio > best.ph.ratio ? x : best), order[0]);
  const sides = order.filter((x) => x !== h);
  const left = sides.filter((_, i) => i % 2 === 0), right = sides.filter((_, i) => i % 2 === 1);

  useEffect(() => {
    if (still) return;
    let s0 = 2;
    const measure = () => {
      const b = hero.current.querySelector(".sh-b");
      s0 = Math.max(innerWidth / Math.max(1, b.offsetWidth), innerHeight / Math.max(1, b.offsetHeight)) * 1.02;
    };
    measure();
    addEventListener("resize", measure);
    const off = trackScroll(outer.current, (r, vh) => {
      const p = pinProgress(r, vh);
      const e = 1 - Math.pow(1 - clamp01(p / 0.62), 3);
      pin.current.style.setProperty("--zs", (s0 + (1 - s0) * e).toFixed(4));
      pin.current.style.setProperty("--zo", clamp01((p - 0.45) / 0.35).toFixed(4));
    });
    return () => { off(); removeEventListener("resize", measure); };
  }, [still]);

  const shot = (x, cls) => <Shot key={x.ph.key} ph={x.ph} className={cls} sizes={cls === "z-hero" ? "(max-width: 760px) 90vw, 70vw" : "(max-width: 760px) 44vw, 24vw"} onOpen={() => onOpen(stop.start + x.k)} />;
  return (
    <div className={"sc-zoom" + (still ? " still" : "")} ref={outer}>
      <div className="sc-zoom-pin" ref={pin}>
        <div className="sc-zoom-grid">
          <div className="z-col l">{left.map((x) => shot(x, "z-side"))}</div>
          <div className="z-mid" ref={hero}>{shot(h, "z-hero")}</div>
          <div className="z-col r">{right.map((x) => shot(x, "z-side"))}</div>
        </div>
      </div>
    </div>
  );
}

// L'heure dorée : les photos « se développent » (du flou sépia à la couleur) pendant que le soleil descend.
function Sunset({ stop, onOpen }) {
  return (
    <div className="sc-sun jn-w">
      {stop.photos.map((ph, k) => (
        <Shot key={ph.key} ph={ph} sizes="(max-width: 760px) 92vw, 34vw" style={{ "--d": (k % 3) * 0.14 + "s" }} onOpen={() => onOpen(stop.start + k)} />
      ))}
    </div>
  );
}

// À table : des tirages instantanés tombent sur la table, sous la lampe.
const ROT = [-5, 3.5, -2, 6, -4, 2.5];
function Table({ stop, onOpen }) {
  return (
    <div className="sc-table jn-w">
      {stop.photos.map((ph, k) => (
        <Shot key={ph.key} ph={ph} sizes="(max-width: 760px) 80vw, 30vw" style={{ "--r": ROT[k % ROT.length] + "deg", "--d": k * 0.16 + "s" }} onOpen={() => onOpen(stop.start + k)} />
      ))}
    </div>
  );
}

// La nuit : grandes images, lueur bleue, zoom très lent.
function Night({ stop, onOpen }) {
  return (
    <div className="sc-night jn-w">
      {stop.photos.map((ph, k) => (
        <Shot key={ph.key} ph={ph} sizes="(max-width: 760px) 92vw, 60vw" style={{ "--d": k * 0.2 + "s" }} onOpen={() => onOpen(stop.start + k)} />
      ))}
    </div>
  );
}

export const SCENES = { collage: Collage, rail: Rail, zoom: Zoom, sunset: Sunset, table: Table, night: Night };
