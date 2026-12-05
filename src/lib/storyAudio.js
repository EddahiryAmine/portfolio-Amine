import { getAudioCtx } from "./audioUnlock.js";

// Son de la story : musique douce générée en direct (aucun fichier, aucun droit d'auteur),
// voix par diapositive (fichiers MP3), bruitages (compte à rebours, vague). La musique baisse sous la voix.
const MUSIC_VOL = 0.5, DUCK_VOL = 0.14;
const buffers = new Map();

export function createStoryAudio() {
  const ctx = getAudioCtx();
  if (!ctx) return null;
  if (ctx.state === "suspended") ctx.resume().catch(() => {});

  const master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);
  const music = ctx.createGain(); music.gain.value = 0; music.connect(master);
  const voiceBus = ctx.createGain(); voiceBus.gain.value = 1; voiceBus.connect(master);
  const sfx = ctx.createGain(); sfx.gain.value = 0.35; sfx.connect(master);

  // Réverbération (réponse impulsionnelle générée)
  const verb = ctx.createConvolver();
  const len = ctx.sampleRate * 2.4, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
  verb.buffer = ir;
  const wet = ctx.createGain(); wet.gain.value = 0.32; verb.connect(wet); wet.connect(music);
  const dry = ctx.createGain(); dry.gain.value = 0.8; dry.connect(music);
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1500; lp.Q.value = 0.4;
  lp.connect(dry); lp.connect(verb);
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

  // Musique : progression Am7 – Fmaj7 – Cmaj7 – G6, nappes + basse + rythme léger (88 BPM)
  const BPM = 88, step = 60 / BPM / 4; // double croche
  const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const CHORDS = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 64]];
  const BASS = [45, 41, 36, 43];
  let stepN = 0, next = 0, timer = null;

  const pad = (t, notes, dur) => notes.forEach((m, i) => {
    [-6, 6].forEach((det) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = i === 0 ? "triangle" : "sawtooth"; o.frequency.value = freq(m + 12); o.detune.value = det;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.022, t + 0.6); g.gain.setValueAtTime(0.022, t + dur - 0.5); g.gain.linearRampToValueAtTime(0, t + dur + 0.3);
      o.connect(g); g.connect(lp); o.start(t); o.stop(t + dur + 0.4);
    });
  });
  const bass = (t, m, dur) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.value = freq(m);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.04); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(dry); o.start(t); o.stop(t + dur + 0.05);
  };
  const kick = (t) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.22);
    g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(g); g.connect(dry); o.start(t); o.stop(t + 0.32);
  };
  const hat = (t, v) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = "highpass"; f.frequency.value = 7500;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05); s.connect(f); f.connect(g); g.connect(dry); s.start(t, Math.random() * 0.5, 0.06);
  };
  const pluck = (t, m) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "triangle"; o.frequency.value = freq(m + 24);
    g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5); o.connect(g); g.connect(lp); o.start(t); o.stop(t + 0.55);
  };
  const ARP = [0, 2, 1, 3, 2, 1, 3, 0];
  function schedule() {
    while (next < ctx.currentTime + 0.15) {
      const bar = Math.floor(stepN / 16) % 4, s16 = stepN % 16;
      if (s16 === 0) { pad(next, CHORDS[bar], step * 16); bass(next, BASS[bar], step * 7); }
      if (s16 === 8) bass(next, BASS[bar], step * 6);
      if (stepN >= 32) { if (s16 % 8 === 0) kick(next); if (s16 % 4 === 2) hat(next, 0.05); if (s16 % 2 === 1) hat(next, 0.018); }
      if (stepN >= 16 && s16 % 2 === 0) pluck(next, CHORDS[bar][ARP[(s16 / 2) % 8]]);
      next += step; stepN++;
    }
  }

  let voiceSrc = null, muted = false;
  const api = {
    startMusic() {
      if (timer) return;
      next = ctx.currentTime + 0.08; stepN = 0;
      timer = setInterval(schedule, 30); schedule();
      music.gain.cancelScheduledValues(ctx.currentTime);
      music.gain.setValueAtTime(0, ctx.currentTime); music.gain.linearRampToValueAtTime(MUSIC_VOL, ctx.currentTime + 2.5);
    },
    async load(url) {
      if (!url) return null;
      if (buffers.has(url)) return buffers.get(url);
      const p = fetch(url).then((r) => r.arrayBuffer()).then((b) => new Promise((ok, ko) => ctx.decodeAudioData(b, ok, ko))).catch(() => null);
      buffers.set(url, p);
      return p;
    },
    // Joue la voix d'une diapositive ; renvoie sa durée en secondes (0 si absente)
    async voice(url) {
      api.stopVoice();
      const buf = await api.load(url);
      if (!buf) return 0;
      const s = ctx.createBufferSource(); s.buffer = buf; s.connect(voiceBus);
      const t = ctx.currentTime + 0.35; // laisse la vague de couleur passer
      music.gain.cancelScheduledValues(ctx.currentTime);
      music.gain.setTargetAtTime(DUCK_VOL, ctx.currentTime, 0.15);
      s.start(t);
      s.onended = () => { if (voiceSrc === s) { voiceSrc = null; music.gain.setTargetAtTime(MUSIC_VOL, ctx.currentTime, 0.6); } };
      voiceSrc = s;
      return buf.duration;
    },
    stopVoice() { if (voiceSrc) { try { voiceSrc.onended = null; voiceSrc.stop(); } catch { /* déjà fini */ } voiceSrc = null; music.gain.setTargetAtTime(MUSIC_VOL, ctx.currentTime, 0.4); } },
    // Bruitages
    blip(high) {
      const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.value = high ? 1320 : 660;
      g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35); o.connect(g); g.connect(sfx); o.start(t); o.stop(t + 0.4);
    },
    whoosh() {
      const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = "bandpass"; f.Q.value = 1.2;
      f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(3200, t + 0.45);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.45, t + 0.12); g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      s.connect(f); f.connect(g); g.connect(sfx); s.start(t, 0, 0.65);
    },
    setMuted(m) { muted = m; master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.08); },
    get muted() { return muted; },
    pause() { ctx.suspend().catch(() => {}); },
    resume() { ctx.resume().catch(() => {}); },
    stop() {
      api.stopVoice();
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0, t + 0.5);
      clearInterval(timer); timer = null;
      setTimeout(() => { try { master.disconnect(); } catch { /* rien */ } }, 700);
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
    },
  };
  return api;
}
