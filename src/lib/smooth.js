import Lenis from "lenis";
import "lenis/dist/lenis.css";

// Défilement fluide à la molette et au pavé tactile (sur téléphone, le défilement natif est gardé).
// Les calques posés par-dessus la page (intro, story, visionneuse, palette, fenêtres, chat)
// gardent leur propre défilement.
let lenis = null;

export function startSmooth() {
  if (lenis || typeof window === "undefined") return lenis;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || matchMedia("(pointer: coarse)").matches) return null;
  lenis = new Lenis({
    lerp: 0.09,
    smoothWheel: true,
    autoRaf: true,
    prevent: (node) => !!node.closest?.(".ix, .wr, .lb, .pal, .modal, .chat-l, [data-lenis-prevent]"),
  });
  // Quand une fenêtre bloque la page (body en overflow hidden), le défilement fluide s'arrête aussi.
  const sync = () => (document.body.style.overflow === "hidden" ? lenis.stop() : lenis.start());
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ["style"] });
  sync();
  return lenis;
}

// Défile jusqu'à un élément (fluide si possible, sinon défilement natif).
export function scrollToEl(el, offset = 0) {
  if (!el) return;
  if (lenis) {
    lenis.resize(); // la page a pu grandir (galerie ouverte) : Lenis remesure avant de calculer la cible
    lenis.scrollTo(el, { offset, duration: 1.4 });
  } else el.scrollIntoView({ behavior: "smooth" });
}

// Retour en haut immédiat (changement de page).
export function jumpTop() {
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
  else scrollTo(0, 0);
}

// Remonte tout en haut en douceur (« Refaire le voyage »).
export function scrollToTop() {
  if (lenis) lenis.scrollTo(0, { duration: 2.6 });
  else scrollTo({ top: 0, behavior: "smooth" });
}
