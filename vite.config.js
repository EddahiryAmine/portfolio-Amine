import { execSync } from "node:child_process";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Empreinte du build affichée dans le pied de page : commit déployé (Vercel, sinon git local) et date.
const git = (cmd) => { try { return execSync(cmd, { stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); } catch { return ""; } };
const env = process.env;
const sha = env.VERCEL_GIT_COMMIT_SHA || git("git rev-parse HEAD");
const repo = env.VERCEL_GIT_REPO_OWNER && env.VERCEL_GIT_REPO_SLUG ? `https://github.com/${env.VERCEL_GIT_REPO_OWNER}/${env.VERCEL_GIT_REPO_SLUG}` : "";
const BUILD = { sha: sha.slice(0, 7), url: repo && sha ? `${repo}/commit/${sha}` : "", at: new Date().toISOString() };

export default defineConfig({ plugins: [react()], define: { __BUILD__: JSON.stringify(BUILD) } });
