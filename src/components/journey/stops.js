import { PHOTOS } from "../../data/photos.js";

// Le côté perso raconte une journée à Casablanca, du port le matin jusqu'à la nuit.
// Chaque photo rejoint le premier arrêt (ordre PRIORITY) dont elle porte un tag ;
// une photo sans tag connu part dans « La ville ». Un arrêt sans photo est sauté.
export const STOPS = [
  {
    id: "port", tags: ["marina"], time: "07:10", scene: "collage",
    title: { fr: "Le port", en: "The harbour" },
    line: { fr: "Le matin, je commence souvent par la marina. La mer est calme, la ville pas encore réveillée.", en: "Mornings often start at the marina. The sea is calm, the city not quite awake yet." },
  },
  {
    id: "ville", tags: ["street", "archi"], time: "11:40", scene: "rail",
    title: { fr: "La ville", en: "The city" },
    line: { fr: "Puis la ville : le tram, les façades, les rues que je traverse tous les jours.", en: "Then the city: the tram, the façades, the streets I cross every day." },
  },
  {
    id: "nb", tags: ["bw"], time: "15:20", scene: "zoom",
    title: { fr: "Noir et blanc", en: "Black and white" },
    line: { fr: "Certaines images n’ont pas besoin de couleur.", en: "Some pictures don’t need colour." },
  },
  {
    id: "or", tags: ["golden"], time: "18:45", scene: "sunset",
    title: { fr: "L’heure dorée", en: "Golden hour" },
    line: { fr: "Mon moment préféré. Pendant vingt minutes, tout devient doré.", en: "My favourite moment. For twenty minutes, everything turns gold." },
  },
  {
    id: "table", tags: ["table"], time: "20:30", scene: "table",
    title: { fr: "À table", en: "Dinner" },
    line: { fr: "Un café, un dîner, une table près de la fenêtre.", en: "A coffee, a dinner, a table by the window." },
  },
  {
    id: "nuit", tags: ["nuit"], time: "23:50", scene: "night",
    title: { fr: "La nuit", en: "Night" },
    line: { fr: "Et la nuit, la ville change de visage.", en: "And at night, the city shows another face." },
  },
];
export const END_TIME = "00:40";
const PRIORITY = ["nuit", "table", "nb", "or", "port", "ville"];
const MAX = 16; // au-delà, les photos restent dans la galerie complète

// Couleurs du ciel (haut, bas, halo) et présence du soleil et des étoiles à chaque moment du voyage.
export const SKY = {
  start: { top: "#04050B", bot: "#0B0E1C", glow: "#3B4B8F", sun: 0, stars: 0.55 },
  port: { top: "#0A1326", bot: "#2B2440", glow: "#F2A08A", sun: 0, stars: 0.12 },
  ville: { top: "#0B2034", bot: "#1B3A52", glow: "#8EC5E8", sun: 0, stars: 0 },
  nb: { top: "#0D0E10", bot: "#25262A", glow: "#C4C8CF", sun: 0, stars: 0 },
  or: { top: "#22132A", bot: "#6A361C", glow: "#FFAE63", sun: 1, stars: 0 },
  table: { top: "#150C11", bot: "#30171A", glow: "#E47B52", sun: 0, stars: 0.15 },
  nuit: { top: "#02030A", bot: "#071029", glow: "#4F6FFF", sun: 0, stars: 1 },
  end: { top: "#02030A", bot: "#05070F", glow: "#2E3C7A", sun: 0, stars: 0.8 },
};

export const toMin = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
export const fmtMin = (m) => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(x / 60)).padStart(2, "0") + ":" + String(x % 60).padStart(2, "0"); };
// Durée entre deux horaires, en « 4 h 30 » (passe minuit si besoin).
export const gap = (a, b) => { const d = (toMin(b) - toMin(a) + 1440) % 1440; const h = Math.floor(d / 60), m = d % 60; return h ? `${h} h${m ? " " + String(m).padStart(2, "0") : ""}` : `${m} min`; };

export function buildJourney(photos = PHOTOS) {
  const by = Object.fromEntries(STOPS.map((s) => [s.id, []]));
  for (const ph of photos) {
    const id = PRIORITY.find((k) => STOPS.find((s) => s.id === k).tags.some((t) => ph.tags.includes(t))) || "ville";
    by[id].push(ph);
  }
  let n = 0;
  const stops = STOPS.filter((s) => by[s.id].length).map((s) => {
    const list = by[s.id].slice(0, MAX);
    const stop = { ...s, photos: list, start: n };
    n += list.length;
    return stop;
  });
  return { stops, flat: stops.flatMap((s) => s.photos) };
}
