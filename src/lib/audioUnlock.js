// Contexte audio partagé, « déverrouillé » au clic sur le bouton de la story.
// Les navigateurs (surtout iPhone) n'autorisent le son qu'après un geste de l'utilisateur.
let ctx = null;
export function getAudioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
}
export function unlockAudio() {
  const c = getAudioCtx();
  if (!c) return;
  if (c.state === "suspended") c.resume().catch(() => {});
  // un son vide joué pendant le geste suffit à débloquer iOS
  try { const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch { /* rien */ }
}
