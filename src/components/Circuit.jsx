import { useEffect, useRef } from "react";
import { reducedMotion } from "../hooks/useReducedMotion.js";

// Grille « circuit » derrière le hero : des impulsions lumineuses filent le long des pistes et
// tournent aux croisements (comme des requêtes entre services) ; le curseur éclaire les points proches.
// Dessin en canvas 2D, en pause quand le hero n'est pas à l'écran ou que l'onglet est caché.
const S = 28; // pas de la grille (px)
const RGB = ["91,140,255", "34,211,238", "167,139,250"]; // bleu, cyan, violet
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export default function Circuit() {
  const ref = useRef(null);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv.getContext("2d");
    const still = reducedMotion();
    const touch = matchMedia("(pointer: coarse)").matches;
    let w = 0, h = 0, dpr = 1, base = null, raf = 0, visible = true, last = 0, nextSpawn = 0, rect = null;
    const mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999 };
    const pulses = [];

    const node = (v) => Math.round((v - S / 2) / S) * S + S / 2;

    const size = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(2, devicePixelRatio || 1);
      w = r.width; h = r.height;
      cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr));
      // Grille de base dessinée une seule fois, qui s'estompe vers les bords.
      base = document.createElement("canvas");
      base.width = cv.width; base.height = cv.height;
      const b = base.getContext("2d");
      b.scale(dpr, dpr);
      for (let x = S / 2; x < w; x += S) {
        for (let y = S / 2; y < h; y += S) {
          const dx = (x - w / 2) / (w * 0.62), dy = (y - h * 0.42) / (h * 0.78);
          const a = 0.34 * Math.max(0, 1 - Math.hypot(dx, dy));
          if (a > 0.015) { b.fillStyle = `rgba(150,172,235,${a.toFixed(3)})`; b.fillRect(x - 0.8, y - 0.8, 1.6, 1.6); }
        }
      }
      draw(0);
    };

    const spawn = () => {
      const [dx, dy] = DIRS[(Math.random() * 4) | 0];
      const x = node(Math.random() * w), y = node(Math.random() * h * 0.9);
      pulses.push({ x, y, dx, dy, nx: x, ny: y, trail: [[x, y]], speed: 90 + Math.random() * 120, life: 0, max: 2.6 + Math.random() * 3, c: RGB[Math.random() < 0.6 ? 0 : Math.random() < 0.6 ? 1 : 2] });
    };

    const step = (pl, dt) => {
      pl.life += dt;
      let move = pl.speed * dt;
      while (move > 0) {
        const tx = pl.nx + pl.dx * S, ty = pl.ny + pl.dy * S; // prochain croisement
        const rest = Math.hypot(tx - pl.x, ty - pl.y);
        if (move < rest) { pl.x += pl.dx * move; pl.y += pl.dy * move; move = 0; }
        else {
          move -= rest; pl.x = pl.nx = tx; pl.y = pl.ny = ty;
          pl.trail.push([tx, ty]); if (pl.trail.length > 9) pl.trail.shift();
          if (Math.random() < 0.28) { // tourne à 90° au croisement, comme une piste de circuit
            const turn = pl.dx ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]];
            [pl.dx, pl.dy] = turn[(Math.random() * 2) | 0];
          }
        }
      }
    };

    const draw = (dt) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      if (base) ctx.drawImage(base, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Points éclairés par le curseur.
      if (!touch && mouse.x > -999) {
        const R = 170;
        for (let x = node(mouse.x - R); x <= mouse.x + R; x += S) {
          for (let y = node(mouse.y - R); y <= mouse.y + R; y += S) {
            const d2 = (x - mouse.x) ** 2 + (y - mouse.y) ** 2;
            const a = 0.75 * Math.exp(-d2 / (2 * 62 * 62));
            if (a > 0.03) { ctx.fillStyle = `rgba(120,165,255,${a.toFixed(3)})`; ctx.fillRect(x - 1, y - 1, 2, 2); }
          }
        }
      }

      // Impulsions : une traînée qui s'efface et une tête lumineuse.
      for (const pl of pulses) {
        const fade = Math.min(1, pl.life / 0.3, (pl.max - pl.life) / 0.6);
        const pts = [...pl.trail, [pl.x, pl.y]];
        ctx.lineWidth = 1.4; ctx.lineCap = "round";
        for (let k = 1; k < pts.length; k++) {
          ctx.strokeStyle = `rgba(${pl.c},${((k / pts.length) * 0.9 * fade).toFixed(3)})`;
          ctx.beginPath(); ctx.moveTo(pts[k - 1][0], pts[k - 1][1]); ctx.lineTo(pts[k][0], pts[k][1]); ctx.stroke();
        }
        const g = ctx.createRadialGradient(pl.x, pl.y, 0, pl.x, pl.y, 14);
        g.addColorStop(0, `rgba(${pl.c},${(0.55 * fade).toFixed(3)})`); g.addColorStop(1, `rgba(${pl.c},0)`);
        ctx.fillStyle = g; ctx.fillRect(pl.x - 14, pl.y - 14, 28, 28);
        ctx.fillStyle = `rgba(235,242,255,${(0.95 * fade).toFixed(3)})`; ctx.fillRect(pl.x - 1.3, pl.y - 1.3, 2.6, 2.6);
      }
    };

    const loop = (now) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      mouse.x += (mouse.tx - mouse.x) * 0.18; mouse.y += (mouse.ty - mouse.y) * 0.18;
      if (now > nextSpawn && pulses.length < (touch ? 6 : 14)) { spawn(); nextSpawn = now + (touch ? 800 : 320); }
      for (const pl of pulses) step(pl, dt);
      for (let i = pulses.length - 1; i >= 0; i--) {
        const pl = pulses[i];
        if (pl.life > pl.max || pl.x < -S || pl.x > w + S || pl.y < -S || pl.y > h + S) pulses.splice(i, 1);
      }
      draw(dt);
      raf = requestAnimationFrame(loop);
    };
    const play = () => { if (!still && !raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } };

    const onMove = (e) => {
      if (!rect) rect = cv.getBoundingClientRect();
      mouse.tx = e.clientX - rect.left; mouse.ty = e.clientY - rect.top;
      if (mouse.x < -999) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
    };
    const onScroll = () => { rect = null; };
    const onVis = () => (document.hidden ? null : play());

    const ro = new ResizeObserver(() => { size(); rect = null; });
    ro.observe(cv);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) play(); }, { threshold: 0 });
    io.observe(cv);
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    size();
    play();
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      removeEventListener("pointermove", onMove); removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return <canvas className="hx-circuit" ref={ref} aria-hidden="true" />;
}
