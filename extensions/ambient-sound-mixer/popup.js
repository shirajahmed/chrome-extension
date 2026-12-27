function createNoiseBuffer(ctx) {
  const bufferSize = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const output = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    output[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function buildChannel(ctx, buffer, filterType, freq, q) {
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.value = freq;
  if (q) filter.Q.value = q;

  const gain = ctx.createGain();
  gain.gain.value = 0;

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start();
  return { src, gain, filter };
}

document.addEventListener('DOMContentLoaded', () => {
  const toggleBtn = document.getElementById('toggleBtn');
  const muteBtn = document.getElementById('muteBtn');
  const sliders = {
    rain: document.getElementById('rain'),
    waves: document.getElementById('waves'),
    wind: document.getElementById('wind'),
    white: document.getElementById('white')
  };

  let ctx = null;
  let nodes = null;
  let isPlaying = false;

  function applyVolumes() {
    if (!nodes || !ctx) return;
    const now = ctx.currentTime;
    nodes.rain.gain.gain.setTargetAtTime((Number(sliders.rain.value) / 100) * 0.25, now, 0.08);
    nodes.waves.gain.gain.setTargetAtTime((Number(sliders.waves.value) / 100) * 0.35, now, 0.08);
    nodes.wind.gain.gain.setTargetAtTime((Number(sliders.wind.value) / 100) * 0.25, now, 0.08);
    nodes.white.gain.gain.setTargetAtTime((Number(sliders.white.value) / 100) * 0.12, now, 0.08);
  }

  function startAudio() {
    if (!ctx) {
      ctx = new AudioContext();
      const buffer = createNoiseBuffer(ctx);
      nodes = {
        rain: buildChannel(ctx, buffer, 'bandpass', 1100, 0.7),
        waves: buildChannel(ctx, buffer, 'lowpass', 320, 1.0),
        wind: buildChannel(ctx, buffer, 'bandpass', 480, 2.5),
        white: buildChannel(ctx, buffer, 'lowpass', 6000, 0.5)
      };

      // Gentle slow modulation on ocean waves
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.12;
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(nodes.waves.filter.frequency);
      lfo.start();
    } else if (ctx.state === 'suspended') {
      ctx.resume();
    }
    isPlaying = true;
    toggleBtn.textContent = 'Pause';
    applyVolumes();
  }

  function pauseAudio() {
    if (ctx && ctx.state === 'running') {
      ctx.suspend();
    }
    isPlaying = false;
    toggleBtn.textContent = 'Play';
  }

  toggleBtn.addEventListener('click', () => {
    if (isPlaying) pauseAudio();
    else startAudio();
  });

  muteBtn.addEventListener('click', () => {
    Object.values(sliders).forEach((s) => { s.value = '0'; });
    applyVolumes();
  });

  Object.values(sliders).forEach((s) => {
    s.addEventListener('input', applyVolumes);
  });
});
