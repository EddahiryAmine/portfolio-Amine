// Espace admin (/admin) : une seule fonction serverless, action choisie par ?action=...
// Variables d'environnement Vercel (voir README, section Admin) :
//   ADMIN_PASSWORD_HASH (obligatoire)  : généré par `node scripts/admin-setup.mjs`
//   ADMIN_SESSION_SECRET (obligatoire) : longue chaîne aléatoire (générée par le même script)
//   ADMIN_TOTP_SECRET (recommandé)     : active le code à 6 chiffres (Google Authenticator)
//   GITHUB_TOKEN (obligatoire)         : jeton GitHub « fine-grained », accès Contents: Read and write au seul dépôt du portfolio
//   GITHUB_REPO (obligatoire)          : ex. EddahiryAmine/portfolio-Amine ; GITHUB_BRANCH (facultatif, défaut main)
import {
  DATA_PATHS, PHOTO_DIR, checkSession, clearFailures, clientIp, github, imageType, makeSession, readCookie, recordFailure,
  sameOrigin, sessionCookie, slugify, toJson, tooManyAttempts, totp, validatePhotos, validateSite, verifyPassword, verifyTotp,
  AUTH_PATH, hashPassword, openHash, sealHash, sessionStart, CV_DIR, CV_LANGS, CV_MANIFEST, cvPdfName, pdfProblem,
} from "./_lib/admin.js";
import { feedbackStore, validateInbox } from "./_lib/feedback.js";

export const config = { api: { bodyParser: { sizeLimit: "4mb" } } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const send = (res, status, body) => { res.setHeader("Cache-Control", "no-store"); res.setHeader("X-Robots-Tag", "noindex"); return res.status(status).json(body); };

// Tolère les erreurs de copier-coller dans Vercel (ligne entière « NOM = valeur », espaces, guillemets).
const lastToken = (v) => String(v || "").trim().replace(/^["']|["']$/g, "").split(/[\s=]+/).filter(Boolean).pop() || "";
function cleanEnv(raw) {
  const hash = String(raw.ADMIN_PASSWORD_HASH || "").match(/scrypt\$\d+\$\d+\$\d+\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+/)?.[0] || "";
  return {
    ...raw,
    ADMIN_PASSWORD_HASH: hash,
    ADMIN_SESSION_SECRET: lastToken(raw.ADMIN_SESSION_SECRET),
    ADMIN_TOTP_SECRET: raw.ADMIN_TOTP_SECRET ? lastToken(raw.ADMIN_TOTP_SECRET).toUpperCase() : "",
    GITHUB_TOKEN: lastToken(raw.GITHUB_TOKEN),
    GITHUB_REPO: lastToken(raw.GITHUB_REPO),
  };
}

export default async function handler(req, res, deps = {}) {
  const raw = deps.env || process.env;
  const env = cleanEnv(raw);
  const gh = () => (deps.github || github)(env);
  const action = String(req.query?.action || "");
  const secret = env.ADMIN_SESSION_SECRET;

  if (!env.ADMIN_PASSWORD_HASH || !secret || secret.length < 32) return send(res, 503, { error: "not_configured" });
  const hasGithub = !!(env.GITHUB_TOKEN && env.GITHUB_REPO) || !!deps.github;
  // Mot de passe en vigueur : celui changé depuis /admin (chiffré dans le dépôt), sinon celui de Vercel.
  async function currentHash() {
    if (!hasGithub) return env.ADMIN_PASSWORD_HASH;
    const file = await gh().readJsonOptional(AUTH_PATH); // { sha, data: { note, data: <chiffré> } }
    return file?.data?.data ? openHash(file.data.data, secret) : env.ADMIN_PASSWORD_HASH;
  }

  // ----- Connexion -----
  if (action === "login") {
    if (req.method !== "POST") return send(res, 405, { error: "method" });
    if (!sameOrigin(req)) return send(res, 403, { error: "origin" });
    const ip = clientIp(req);
    if (tooManyAttempts(ip)) return send(res, 429, { error: "rate" });
    const { password, code } = req.body || {};
    await sleep(deps.noDelay ? 0 : 600); // ralentit les essais automatisés
    let hash;
    try { hash = await currentHash(); } catch { return send(res, 502, { error: "upstream" }); } // en cas de doute : on refuse
    const okPass = typeof password === "string" && password.length <= 200 && verifyPassword(password, hash);
    const needCode = !!env.ADMIN_TOTP_SECRET;
    const okCode = !needCode || verifyTotp(env.ADMIN_TOTP_SECRET, code);
    if (!okPass || !okCode) {
      recordFailure(ip);
      // Journal privé (visible seulement dans Vercel → Logs) : quel facteur a échoué, et décalage d'horloge du code.
      let drift = null;
      if (needCode && /^\d{6}$/.test(String(code || "")) && !okCode) {
        for (let w = -20; w <= 20 && drift === null; w++) if (totp(env.ADMIN_TOTP_SECRET, Date.now() + w * 30000) === String(code)) drift = w * 30;
      }
      console.warn(JSON.stringify({ event: "admin_login_failed", passwordOk: okPass, codeOk: okCode, codeFormatOk: /^\d{6}$/.test(String(code || "")), clockDriftSeconds: drift }));
      return send(res, 401, { error: "invalid", needCode });
    }
    clearFailures(ip);
    res.setHeader("Set-Cookie", sessionCookie(makeSession(secret)));
    return send(res, 200, { ok: true });
  }

  // ----- État de session (indique aussi si le code à 6 chiffres est demandé) -----
  if (action === "session") {
    return send(res, 200, { authenticated: checkSession(readCookie(req, "adm"), secret), needCode: !!env.ADMIN_TOTP_SECRET });
  }

  // ----- Toutes les autres actions exigent une session valide -----
  const token = readCookie(req, "adm");
  if (!checkSession(token, secret)) return send(res, 401, { error: "unauthenticated" });
  // Session active : on repousse l’expiration de 30 min (sans dépasser la durée maximale).
  if (action !== "logout") res.setHeader("Set-Cookie", sessionCookie(makeSession(secret, Date.now(), sessionStart(token))));

  // ----- Diagnostic de configuration (connecté uniquement) : « format correct ou non », aucune valeur révélée -----
  if (action === "check") {
    // Test en lecture seule : le jeton GitHub peut-il lire les données du dépôt ?
    let githubAccess = false, readStatus = null;
    try { githubAccess = !!(await gh().readJson(DATA_PATHS.site)).sha; } catch (e) { githubAccess = false; readStatus = e.status || null; }
    const w = githubAccess && gh().canWrite ? await gh().canWrite() : { ok: false, status: readStatus };
    return send(res, 200, {
      githubAccess, githubWrite: w.ok, githubWriteStatus: w.status,
      versionExposed: !!env.VERCEL_GIT_COMMIT_SHA,
      deployedCommit: (env.VERCEL_GIT_COMMIT_SHA || "").slice(0, 7) || null,
      passwordHash: !!env.ADMIN_PASSWORD_HASH,
      sessionSecret: secret.length >= 32,
      totpSecret: !env.ADMIN_TOTP_SECRET || /^[A-Z2-7]{16,64}$/.test(env.ADMIN_TOTP_SECRET),
      githubToken: /^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(env.GITHUB_TOKEN),
      githubRepo: /^[\w.-]+\/[\w.-]+$/.test(env.GITHUB_REPO),
      serverTime: new Date().toISOString(),
    });
  }



  if (action === "logout") {
    if (req.method !== "POST" || !sameOrigin(req)) return send(res, 403, { error: "origin" });
    res.setHeader("Set-Cookie", sessionCookie("", 0));
    return send(res, 200, { ok: true });
  }

  // ----- Version actuellement en ligne (pour suivre la publication) -----
  if (action === "version") return send(res, 200, { commit: env.VERCEL_GIT_COMMIT_SHA || null });

  try {
    // ----- Changement de mot de passe : ancien mot de passe + code à 6 chiffres exigés -----
    if (action === "password") {
      if (req.method !== "POST" || !sameOrigin(req)) return send(res, 403, { error: "origin" });
      const ip = clientIp(req);
      if (tooManyAttempts(ip)) return send(res, 429, { error: "rate" });
      const { current, code, next } = req.body || {};
      await sleep(deps.noDelay ? 0 : 600);
      const okCur = typeof current === "string" && current.length <= 200 && verifyPassword(current, await currentHash());
      const okCode = !env.ADMIN_TOTP_SECRET || verifyTotp(env.ADMIN_TOTP_SECRET, code);
      if (!okCur || !okCode) { recordFailure(ip); return send(res, 401, { error: "invalid" }); }
      if (typeof next !== "string" || next.length < 12 || next.length > 200) return send(res, 400, { error: "weak" });
      if (next === current) return send(res, 400, { error: "same" });
      const sha = await gh().commit([{ path: AUTH_PATH, content: toJson({ note: "Mot de passe admin haché puis chiffré. Illisible sans la clé secrète de Vercel.", data: sealHash(hashPassword(next), secret) }) }], "admin: changement du mot de passe");
      return send(res, 200, { ok: true, commit: sha });
    }

    // ----- Avis des visiteurs (branche « feedback » : aucune reconstruction du site) -----
    if (action === "feedback" && req.method === "GET") {
      const { sha, data } = await (deps.feedback || feedbackStore(env)).read();
      return send(res, 200, { sha, inbox: validateInbox({ settings: data.settings, entries: data.entries || [] }) });
    }
    if (action === "feedback-save") {
      if (req.method !== "POST" || !sameOrigin(req)) return send(res, 403, { error: "origin" });
      const fs = deps.feedback || feedbackStore(env);
      const inbox = validateInbox(req.body?.inbox);
      const cur = await fs.read();
      if (cur.sha !== (req.body?.sha ?? null)) return send(res, 409, { error: "conflict" });
      const sha = await fs.write(inbox, "admin: modération des avis");
      return send(res, 200, { ok: true, commit: sha });
    }

    // ----- Lecture des données actuelles (depuis GitHub, la source de vérité) -----
    if (action === "data" && req.method === "GET") {
      const g = gh();
      const [site, photos, files, cv, cvFiles] = await Promise.all([g.readJson(DATA_PATHS.site), g.readJson(DATA_PATHS.photos), g.list(PHOTO_DIR),
        g.readJsonOptional(CV_MANIFEST), g.list(CV_DIR).catch(() => [])]);
      const sizes = Object.fromEntries(cvFiles.map((f) => [f.name, f.size]));
      const cvInfo = Object.fromEntries(CV_LANGS.map((l) => [l, { ...(cv?.data?.[l] || {}), size: sizes[cvPdfName(l)] ?? null }]));
      return send(res, 200, { site: site.data, photos: photos.data, siteSha: site.sha, photosSha: photos.sha, files: files.map((f) => f.name), cv: cvInfo });
    }

    if (req.method !== "POST" || !sameOrigin(req)) return send(res, 403, { error: "origin" });
    const g = gh();

    // ----- Publication des textes -----
    if (action === "save") {
      const { site, photos, siteSha, photosSha } = req.body || {};
      validateSite(site);
      validatePhotos(photos);
      const [curSite, curPhotos] = await Promise.all([g.readJson(DATA_PATHS.site), g.readJson(DATA_PATHS.photos)]);
      if (curSite.sha !== siteSha || curPhotos.sha !== photosSha) return send(res, 409, { error: "conflict" });
      const sha = await g.commit([{ path: DATA_PATHS.site, content: toJson(site) }, { path: DATA_PATHS.photos, content: toJson(photos) }], "admin: mise à jour du contenu");
      return send(res, 200, { ok: true, commit: sha });
    }

    // ----- Ajout d'une photo (image + infos dans un seul commit) -----
    if (action === "photo-add") {
      const { image, title, tags, ratio, thumb, md } = req.body || {};
      if (typeof image !== "string" || image.length > 5_600_000) return send(res, 413, { error: "too_large" });
      const buf = Buffer.from(image, "base64");
      const ext = imageType(buf);
      if (!ext) return send(res, 400, { error: "not_image" });
      const cur = await g.readJson(DATA_PATHS.photos);
      const key = `${slugify(title?.fr || "photo")}-${Date.now().toString(36)}`;
      const info = {
        title: String(title?.fr || "").slice(0, 120), title_en: String(title?.en || title?.fr || "").slice(0, 120),
        tags: (Array.isArray(tags) ? tags : []).filter((t) => /^[a-z]{1,20}$/.test(t)).slice(0, 6),
        ratio: Math.min(4, Math.max(0.25, Number(ratio) || 1)), exif: "", added: new Date().toISOString(),
      };
      const photos = { ...cur.data, [key]: info };
      validatePhotos(photos);
      // Versions allégées (facultatives) : vérifiées comme l’original, sinon ignorées (le site retombe sur l’original).
      const extra = [];
      for (const [dir, b64, maxLen] of [["thumbs", thumb, 400_000], ["md", md, 1_600_000]]) {
        if (typeof b64 !== "string" || !b64 || b64.length > maxLen) continue;
        const b = Buffer.from(b64, "base64"), e = imageType(b);
        if (e) extra.push({ path: `${PHOTO_DIR}/${dir}/${key}.${e}`, content: b });
      }
      const sha = await g.commit([{ path: `${PHOTO_DIR}/${key}.${ext}`, content: buf }, ...extra, { path: DATA_PATHS.photos, content: toJson(photos) }], `admin: ajout de la photo ${key}`);
      return send(res, 200, { ok: true, key, commit: sha, info });
    }

    // ----- Nouveau CV (PDF + aperçu de la première page, dans un seul commit) -----
    if (action === "cv-upload") {
      const { lang, pdf, preview } = req.body || {};
      if (!CV_LANGS.includes(lang)) return send(res, 400, { error: "input" });
      // Vercel refuse les requêtes de plus de 4,5 Mo : PDF de 2 Mo maximum (≈ 2,7 Mo en base64) + aperçu.
      if (typeof pdf !== "string" || pdf.length > 2_700_000) return send(res, 413, { error: "too_large" });
      const buf = Buffer.from(pdf, "base64");
      const problem = pdfProblem(buf);
      if (problem) return send(res, 400, { error: problem });
      const files = [{ path: `${CV_DIR}/${cvPdfName(lang)}`, content: buf }];
      let previewName = null;
      if (typeof preview === "string" && preview && preview.length <= 1_200_000) {
        const img = Buffer.from(preview, "base64"), ext = imageType(img);
        if (ext) { previewName = `cv-${lang}.${ext}`; files.push({ path: `${CV_DIR}/${previewName}`, content: img }); }
      }
      const cur = await g.readJsonOptional(CV_MANIFEST);
      const manifest = { ...(cur?.data || {}) };
      const v = Date.now().toString(36);
      manifest[lang] = {
        pdf: `/cv/${cvPdfName(lang)}?v=${v}`,
        preview: previewName ? `/cv/${previewName}?v=${v}` : manifest[lang]?.preview || null,
        updated: new Date().toISOString().slice(0, 10),
      };
      files.push({ path: CV_MANIFEST, content: toJson(manifest) });
      const sha = await g.commit(files, `admin: nouveau CV (${lang.toUpperCase()})`);
      return send(res, 200, { ok: true, commit: sha, cv: manifest[lang] });
    }

    // ----- Suppression d'une photo -----
    if (action === "photo-delete") {
      const { key } = req.body || {};
      if (!/^[a-z0-9-]{1,60}$/.test(String(key))) return send(res, 400, { error: "input" });
      const [cur, files] = await Promise.all([g.readJson(DATA_PATHS.photos), g.list(PHOTO_DIR)]);
      const file = files.find((f) => f.name.replace(/\.[^.]+$/, "") === key);
      if (!file) return send(res, 404, { error: "not_found" });
      const photos = { ...cur.data }; delete photos[key];
      // Supprime aussi les versions allégées si elles existent (dossier absent = rien à faire).
      const extra = [];
      for (const dir of ["thumbs", "md"]) {
        try { (await g.list(`${PHOTO_DIR}/${dir}`)).filter((f) => f.name.replace(/\.[^.]+$/, "") === key).forEach((f) => extra.push({ path: f.path, delete: true })); } catch { /* dossier absent */ }
      }
      const sha = await g.commit([{ path: file.path, delete: true }, ...extra, { path: DATA_PATHS.photos, content: toJson(photos) }], `admin: suppression de la photo ${key}`);
      return send(res, 200, { ok: true, commit: sha });
    }

    return send(res, 404, { error: "action" });
  } catch (e) {
    const msg = String(e?.message || e);
    const isValidation = !/^GitHub|GitHub non configuré/.test(msg);
    return send(res, isValidation ? 400 : 502, { error: isValidation ? "validation" : "upstream", detail: msg.slice(0, 200) });
  }
}
