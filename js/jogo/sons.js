// Gecko.test: sons curtos feitos na hora com Web Audio (nenhum arquivo de áudio). Desligam nos ajustes.
// Acerto = carimbo abafado e um sino de latão; erro = folha virando; virar página = um raspão de papel.
import * as E from './estado.js';
let ctx = null;
function audio() {
  if (!E.estado().ajustes.sons) return null;
  try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
function nota(a, freq, ini, dur, vol, tipo = 'sine') {
  const o = a.createOscillator(), g = a.createGain();
  o.type = tipo; o.frequency.value = freq;
  g.gain.setValueAtTime(0, a.currentTime + ini);
  g.gain.linearRampToValueAtTime(vol, a.currentTime + ini + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + ini + dur);
  o.connect(g).connect(a.destination); o.start(a.currentTime + ini); o.stop(a.currentTime + ini + dur + 0.05);
}
function ruido(a, ini, dur, vol, freq) {
  const n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination); src.start(a.currentTime + ini);
}
export const som = {
  certo() { const a = audio(); if (!a) return; ruido(a, 0, 0.08, 0.5, 180); nota(a, 880, 0.06, 0.5, 0.08, 'triangle'); nota(a, 1320, 0.1, 0.6, 0.05, 'sine'); },
  erro() { const a = audio(); if (!a) return; ruido(a, 0, 0.18, 0.18, 1400); nota(a, 220, 0, 0.25, 0.05, 'triangle'); },
  pagina() { const a = audio(); if (!a) return; ruido(a, 0, 0.12, 0.12, 2400); },
  fim() { const a = audio(); if (!a) return; [660, 880, 990, 1320].forEach((f, i) => nota(a, f, i * 0.11, 0.7, 0.06, 'triangle')); ruido(a, 0, 0.1, 0.4, 160); },
};
