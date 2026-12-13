// Tiny WebAudio feedback: hits, misses, nets, fire, songs. M mutes.
let actx = null, muted = false;
function toggleMute() { muted = !muted; return muted; }
function sfx(kind) {
  if (muted) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = { hit: [180, 90], miss: [420, 300], net: [300, 520], fire: [90, 60, 140],
      song: [392, 494, 587], move: [240], win: [523, 659, 784, 1046] }[kind] || [300];
    notes.forEach((f, i) => {
      const o = actx.createOscillator(), gain = actx.createGain();
      o.type = kind === 'fire' ? 'sawtooth' : 'triangle';
      o.frequency.value = f;
      gain.gain.setValueAtTime(0.08, actx.currentTime + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + i * 0.09 + 0.16);
      o.connect(gain).connect(actx.destination);
      o.start(actx.currentTime + i * 0.09); o.stop(actx.currentTime + i * 0.09 + 0.18);
    });
  } catch { /* audio is optional */ }
}
