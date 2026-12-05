import { PHOTO_INFO } from "./photoInfo.js";

// Toutes les images de src/assets/photos/ sont chargées automatiquement.
// Tri : les plus récentes d’abord (champ « added » de photos.json, rempli par /admin), puis par nom.
// Titres et tags : voir photoInfo.js. title est { fr, en } (utiliser p(photo.title) dans les composants).
const files = import.meta.glob("../assets/photos/*.{jpg,jpeg,png,webp,avif}", { eager: true, query: "?url", import: "default" });
// Versions allégées (générées à l’ajout) : « mini » 480 px et « moyenne » 1080 px. Sans elles, on retombe sur l’original.
const mini = import.meta.glob("../assets/photos/thumbs/*.{jpg,jpeg,png,webp,avif}", { eager: true, query: "?url", import: "default" });
const mid = import.meta.glob("../assets/photos/md/*.{jpg,jpeg,png,webp,avif}", { eager: true, query: "?url", import: "default" });
const byKey = (g) => Object.fromEntries(Object.entries(g).map(([p, u]) => [p.split("/").pop().replace(/\.[^.]+$/, ""), u]));
const MINI = byKey(mini), MID = byKey(mid);

export const TAG_LABELS = {
  bw: { fr: "Noir et blanc", en: "Black & white" }, golden: "Golden hour", table: "Table", street: "Street", nuit: { fr: "Nuit", en: "Night" }, archi: { fr: "Architecture", en: "Architecture" }, marina: "Marina",
};

const NEW_DAYS = 30; // badge « Nouveau » pendant 30 jours après l’ajout
export const PHOTOS = Object.entries(files)
  .map(([path, src]) => {
    const key = path.split("/").pop().replace(/\.[^.]+$/, "");
    const i = PHOTO_INFO[key] || {};
    const fr = i.title || key.replace(/[-_]/g, " ");
    const added = Date.parse(i.added || "") || 0;
    return {
      key, src, thumb: MINI[key] || MID[key] || src, md: MID[key] || src, title: { fr, en: i.title_en || fr }, tags: i.tags || [], ratio: i.ratio || 4 / 5, exif: i.exif || "",
      added, isNew: added > 0 && Date.now() - added < NEW_DAYS * 864e5,
    };
  })
  .sort((a, b) => b.added - a.added || a.key.localeCompare(b.key));
