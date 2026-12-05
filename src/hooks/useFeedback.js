import { useEffect, useState } from "react";
import { TESTIMONIALS } from "../data/testimonials.js";

// Avis affichés sur le site : avis choisis dans /admin (site.json) + avis des visiteurs (API, chargés une fois par visite).
let items = null, loading = null;
const subs = new Set();
const emit = () => subs.forEach((f) => f(items));

function load() {
  if (loading) return loading;
  loading = fetch("/api/feedback", { headers: { accept: "application/json" } })
    .then((r) => (r.ok ? r.json() : { items: [] }))
    .then((d) => { items = Array.isArray(d.items) ? d.items : []; emit(); })
    .catch(() => { items = []; emit(); });
  return loading;
}

// Un avis qu'on vient de publier apparaît tout de suite, sans attendre le cache.
export function addFeedback(item) {
  if (!item) return;
  items = [item, ...(items || []).filter((x) => x.id !== item.id)];
  emit();
}

// Avis visiteurs mis au même format que les avis choisis (quote / role en { fr, en }).
const toCard = (x) => ({ id: x.id, name: x.name, anon: !x.name, role: x.role ? { fr: x.role, en: x.role } : "", quote: { fr: x.message, en: x.message }, rating: x.rating, relation: x.relation, date: x.date, visitor: true });

export function useReviews() {
  const [list, setList] = useState(items);
  useEffect(() => { subs.add(setList); load(); return () => subs.delete(setList); }, []);
  return { reviews: [...TESTIMONIALS, ...(list || []).map(toCard)], loaded: list !== null };
}
