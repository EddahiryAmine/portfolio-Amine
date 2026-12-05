// Avis des visiteurs (fonction serverless Vercel).
//   GET  /api/feedback : avis publiés (mis en cache ~30 s par Vercel)
//   POST /api/feedback : nouvel avis { name?, role?, relation, rating, message, website (piège), t (ms passées sur le formulaire) }
// Stockage : branche GitHub « feedback » (voir api/_lib/feedback.js). Modération depuis /admin.
// Variables : GITHUB_TOKEN, GITHUB_REPO (déjà utilisées par l'admin). Facultatif : RESEND_API_KEY pour être prévenu par email.
import { cleanGithubEnv, clientIp, sameOrigin } from "./_lib/admin.js";
import { checkSubmission, feedbackStore, publicView } from "./_lib/feedback.js";

const hits = new Map(); // limite par visiteur (par instance)
let recent = []; // limite globale (par instance)
const TO = process.env.CONTACT_TO || "eddahiryamine@gmail.com";
const FROM = process.env.CONTACT_FROM || "Portfolio <onboarding@resend.dev>";
const cleanEnv = cleanGithubEnv;

export default async function handler(req, res, deps = {}) {
  const env = cleanEnv(deps.env || process.env);
  const store = deps.store || (env.GITHUB_TOKEN && env.GITHUB_REPO ? feedbackStore(env) : null);
  res.setHeader("X-Robots-Tag", "noindex");

  if (req.method === "GET") {
    if (!store) { res.setHeader("Cache-Control", "no-store"); return res.status(200).json({ items: [] }); }
    try {
      const { data } = await store.read();
      res.setHeader("Cache-Control", "public, max-age=0, s-maxage=30, stale-while-revalidate=300");
      return res.status(200).json({ items: publicView(data) });
    } catch {
      res.setHeader("Cache-Control", "no-store");
      return res.status(200).json({ items: [], degraded: true });
    }
  }

  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  res.setHeader("Cache-Control", "no-store");
  if (!sameOrigin(req)) return res.status(403).json({ error: "origin" });
  if (!store) return res.status(503).json({ error: "disabled" });

  const b = req.body || {};
  if (b.website) return res.status(200).json({ ok: true, status: "pending" }); // champ piège rempli : robot (on fait semblant)
  if (!(Number(b.t) >= 3000)) return res.status(400).json({ error: "fast" }); // formulaire rempli en moins de 3 s : robot

  const ip = clientIp(req), now = Date.now();
  const mine = (hits.get(ip) || []).filter((x) => now - x < 3600e3);
  recent = recent.filter((x) => now - x < 3600e3);
  if (mine.length >= 3 || recent.length >= 40) return res.status(429).json({ error: "rate" });

  const r = checkSubmission(b);
  if (r.error) return res.status(400).json({ error: r.error });
  let saved;
  try { saved = await store.add(r.entry); }
  catch (e) {
    // Journal privé (Vercel → Logs) : cause de l'échec, sans le contenu de l'avis
    console.error(JSON.stringify({ event: "feedback_save_failed", status: e.status || null, message: String(e.message || e).slice(0, 120) }));
    return res.status(502).json({ error: "upstream", code: e.status || null });
  }
  hits.set(ip, [...mine, now]); recent.push(now); // seuls les avis enregistrés comptent dans la limite

  // Prévenir Amine par email (facultatif, n'empêche jamais l'enregistrement)
  if (env.RESEND_API_KEY && !deps.noMail) {
    const e = saved;
    fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [TO], subject: `[Avis portfolio] ${e.name || "Visiteur"} · ${e.rating}/5`,
        text: `${"★".repeat(e.rating)}${"☆".repeat(5 - e.rating)}\n\n« ${e.message} »\n\n— ${e.name || "Visiteur"}${e.role ? ", " + e.role : ""}\nStatut : ${e.status === "published" ? "publié" : "en attente"}\n\nGérer les avis : /admin` }),
      signal: AbortSignal.timeout(8000),
    }).catch(() => {});
  }
  return res.status(200).json({ ok: true, status: saved.status, item: saved.status === "published" ? publicView({ entries: [saved] })[0] : null });
}
