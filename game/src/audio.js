// Code-drawn sound: short WebAudio bleeps, no files and no network. The context is created on the
// first key or click (browsers refuse audio before a gesture); until then every call is a no-op,
// so the simulation can ask for sound freely.

let context = null;
let master = null;

export function unlock() {
  if (context === null) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    context = new AudioCtor();
    master = context.createGain();
    master.gain.value = 0.16;
    master.connect(context.destination);
  }
  if (context.state === 'suspended') context.resume();
}

function tone({ freq, to, type = 'sine', attack = 0.006, decay = 0.22, gain = 1, delay = 0 }) {
  if (context === null) return;
  const start = context.currentTime + delay;
  const osc = context.createOscillator();
  const env = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (to && to !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), start + decay);
  env.gain.setValueAtTime(0.0001, start);
  env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), start + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, start + decay);
  osc.connect(env).connect(master);
  osc.start(start);
  osc.stop(start + decay + 0.02);
}

function noise(duration, gain) {
  if (context === null) return;
  const frames = Math.floor(context.sampleRate * duration);
  const buffer = context.createBuffer(1, frames, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < frames; index += 1) {
    data[index] = (Math.random() * 2 - 1) * (1 - index / frames) ** 2;
  }
  const source = context.createBufferSource();
  const env = context.createGain();
  env.gain.value = gain;
  source.buffer = buffer;
  source.connect(env).connect(master);
  source.start();
}

/** Play one named cue. Unknown names are silent. */
export function sound(name) {
  if (context === null) return;
  switch (name) {
    case 'scan':
      tone({ freq: 760, to: 1500, type: 'sine', decay: 0.24, gain: 0.5 });
      tone({ freq: 1140, to: 1900, type: 'sine', decay: 0.3, gain: 0.22, delay: 0.05 });
      break;
    case 'reveal':
      tone({ freq: 990, type: 'triangle', decay: 0.18, gain: 0.4 });
      tone({ freq: 1480, type: 'triangle', decay: 0.22, gain: 0.25, delay: 0.07 });
      break;
    case 'chart':
      tone({ freq: 660, type: 'triangle', decay: 0.2, gain: 0.5 });
      tone({ freq: 990, type: 'triangle', decay: 0.34, gain: 0.4, delay: 0.08 });
      break;
    case 'discovery':
      tone({ freq: 523, type: 'triangle', decay: 0.16, gain: 0.4 });
      tone({ freq: 784, type: 'triangle', decay: 0.16, gain: 0.4, delay: 0.09 });
      tone({ freq: 1046, type: 'triangle', decay: 0.32, gain: 0.36, delay: 0.18 });
      break;
    case 'alarm':
      tone({ freq: 300, to: 240, type: 'sawtooth', decay: 0.16, gain: 0.32 });
      tone({ freq: 300, to: 240, type: 'sawtooth', decay: 0.16, gain: 0.32, delay: 0.24 });
      break;
    case 'flare':
      noise(0.7, 0.22);
      tone({ freq: 110, to: 60, type: 'sawtooth', decay: 0.8, gain: 0.4 });
      break;
    case 'hit':
      noise(0.24, 0.35);
      tone({ freq: 90, to: 45, type: 'square', decay: 0.24, gain: 0.3 });
      break;
    case 'warp':
      tone({ freq: 200, to: 1400, type: 'sine', decay: 0.62, gain: 0.4 });
      tone({ freq: 300, to: 2000, type: 'triangle', decay: 0.5, gain: 0.2, delay: 0.06 });
      break;
    case 'scoop':
      tone({ freq: 160, to: 240, type: 'sine', decay: 0.16, gain: 0.3 });
      break;
    case 'refuel':
      tone({ freq: 440, type: 'triangle', decay: 0.14, gain: 0.4 });
      tone({ freq: 660, type: 'triangle', decay: 0.2, gain: 0.34, delay: 0.08 });
      break;
    case 'win':
      [523, 659, 784, 1046, 1318].forEach((freq, index) => {
        tone({ freq, type: 'triangle', decay: 0.5, gain: 0.4, delay: index * 0.11 });
      });
      break;
    case 'lose':
      [392, 330, 262, 196].forEach((freq, index) => {
        tone({ freq, type: 'sawtooth', decay: 0.42, gain: 0.24, delay: index * 0.13 });
      });
      break;
  }
}
