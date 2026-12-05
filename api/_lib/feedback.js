// Avis des visiteurs : stockés dans un fichier JSON sur une branche GitHub dédiée (« feedback »),
// que Vercel ne déploie pas. Ajouter / modifier un avis ne reconstruit donc jamais le site.
// Le dépôt est public : on ne stocke que ce qui est affiché (nom, poste, note, message), jamais d'email ni d'IP.
import { github } from "./admin.js";

export const FEEDBACK_BRANCH = "feedback";
export const FEEDBACK_PATH = "feedback.json";
export const RELATIONS = ["colleague", "manager", "mentor", "client", "classmate", "recruiter", "visitor", "other"];
export const STATUSES = ["published", "pending", "hidden"];
const MAX_ENTRIES = 500;

const clean = (v, max) => String(v ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
const cleanText = (v, max) => String(v ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
// Pas de liens dans un avis (première cause de spam)
const HAS_LINK = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|ru|io|xyz|top|info|biz|ma|fr)\b)/i;

export const emptyInbox = () => ({ settings: { autoPublish: true }, entries: [] });

// Contrôle et nettoie un avis envoyé par un visiteur. Renvoie { entry } ou { error }.
export function checkSubmission(b) {
  const name = clean(b.name, 60), role = clean(b.role, 80), message = cleanText(b.message, 800);
  const relation = RELATIONS.includes(b.relation) ? b.relation : "visitor";
  const rating = Math.min(5, Math.max(1, parseInt(b.rating, 10) || 5));
  if (message.length < 10) return { error: "short" };
  if (HAS_LINK.test(message) || HAS_LINK.test(name) || HAS_LINK.test(role)) return { error: "link" };
  return { entry: { name, role, relation, rating, message } };
}

// Valide le fichier complet (utilisé quand l'admin enregistre ses modifications).
export function validateInbox(inbox) {
  if (!inbox || typeof inbox !== "object" || !Array.isArray(inbox.entries)) throw new Error("Données d’avis invalides");
  if (inbox.entries.length > MAX_ENTRIES) throw new Error("Trop d’avis");
  const ids = new Set();
  const entries = inbox.entries.map((e) => {
    if (!e || typeof e.id !== "string" || !/^[a-z0-9]{6,24}$/.test(e.id) || ids.has(e.id)) throw new Error("Identifiant d’avis invalide");
    ids.add(e.id);
    const r = checkSubmission(e);
    if (r.error) throw new Error(`Avis ${e.id} : ${r.error === "short" ? "message trop court" : "lien interdit"}`);
    if (!STATUSES.includes(e.status)) throw new Error(`Avis ${e.id} : statut invalide`);
    const date = Number.isFinite(Date.parse(e.date)) ? new Date(e.date).toISOString() : new Date().toISOString();
    return { id: e.id, ...r.entry, status: e.status, date };
  });
  return { settings: { autoPublish: inbox.settings?.autoPublish !== false }, entries };
}

// Ce que voit le public : les avis publiés seulement, sans le statut.
export const publicView = (inbox) =>
  (inbox?.entries || []).filter((e) => e.status === "published")
    .map(({ id, name, role, relation, rating, message, date }) => ({ id, name, role, relation, rating, message, date }))
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// Accès au fichier sur la branche dédiée (créée au besoin à partir de main).
export function feedbackStore(env, gh = null) {
  const g = gh || github({ ...env, GITHUB_BRANCH: FEEDBACK_BRANCH });
  return {
    async read() {
      try {
        const f = await g.readJsonOptional(FEEDBACK_PATH);
        return f ? { sha: f.sha, data: f.data } : { sha: null, data: emptyInbox() };
      } catch (e) {
        if (e.status === 404) return { sha: null, data: emptyInbox() }; // branche pas encore créée
        throw e;
      }
    },
    async write(data, message) {
      if (g.ensureBranch) await g.ensureBranch(env.GITHUB_BRANCH || "main");
      return g.commit([{ path: FEEDBACK_PATH, content: JSON.stringify(data, null, 2) + "\n" }], message);
    },
    // Ajoute un avis ; réessaie si un autre avis a été enregistré au même moment.
    async add(entry) {
      for (let k = 0; k < 3; k++) {
        const { data } = await this.read();
        const inbox = { settings: { autoPublish: data.settings?.autoPublish !== false }, entries: Array.isArray(data.entries) ? data.entries : [] };
        const full = { id: newId(), ...entry, status: inbox.settings.autoPublish ? "published" : "pending", date: new Date().toISOString() };
        inbox.entries = [full, ...inbox.entries].slice(0, MAX_ENTRIES);
        try { await this.write(inbox, "feedback: nouvel avis"); return full; } catch (e) { if (e.status !== 422 && e.status !== 409) throw e; }
      }
      throw new Error("GitHub occupé");
    },
  };
}
