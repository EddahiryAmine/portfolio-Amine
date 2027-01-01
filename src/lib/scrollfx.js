import { useEffect } from "react";

// Moteur des effets liés au défilement : une seule boucle pour toute la page.
// À chaque image, on lit d'abord toutes les positions, puis on écrit les variables CSS :
// pas d'aller-retour lecture/écriture qui ferait ramer le navigateur.
const items = new Set();
let raf = 0;

function frame() {
  raf = 0;
  const vh = innerHeight, list = [...items];
  const rects = list.map((it) => it.el.getBoundingClientRect());
  list.forEach((it, i) => it.fn(rects[i], vh, it.el));
}

export const requestFx = () => { if (!raf) raf = requestAnimationFrame(frame); };

if (typeof window !== "undefined") {
  addEventListener("scroll", requestFx, { passive: true });
  addEventListener("resize", requestFx);
}

// Appelle fn(rect, hauteurFenêtre, el) à chaque défilement tant que l'élément est suivi.
export function trackScroll(el, fn) {
  const it = { el, fn };
  items.add(it);
  requestFx();
  return () => items.delete(it);
}

export function useScrollFx(ref, fn, deps = []) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => (ref.current ? trackScroll(ref.current, fn) : undefined), deps);
}

export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
