const WORDS = [
  'amber', 'anchor', 'atlas', 'autumn', 'breeze', 'canyon', 'cedar', 'cloud',
  'comet', 'copper', 'coral', 'crystal', 'delta', 'ember', 'falcon', 'forest',
  'galaxy', 'garden', 'glacier', 'harbor', 'horizon', 'island', 'ivory', 'jungle',
  'lantern', 'meadow', 'meteor', 'mirror', 'nebula', 'oasis', 'orchid', 'pebble',
  'planet', 'quartz', 'raven', 'ripple', 'saddle', 'shadow', 'silver', 'spruce',
  'summit', 'thunder', 'timber', 'velvet', 'voyage', 'willow', 'winter', 'zephyr'
];

const COMMON_WEAK = new Set([
  'password', '123456', '12345678', 'qwerty', 'admin', 'letmein', 'welcome', 'iloveyou', 'abc123'
]);

function randomInt(max) {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return arr[0] % max;
}

function generatePassword(len, opts) {
  let pool = '';
  if (opts.upper) pool += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (opts.lower) pool += 'abcdefghijklmnopqrstuvwxyz';
  if (opts.digits) pool += '0123456789';
  if (opts.symbols) pool += '!@#$%^&*()-_=+[]{}';
  if (!pool) return '';

  let result = '';
  for (let i = 0; i < len; i++) {
    result += pool[randomInt(pool.length)];
  }
  return result;
}

function generatePassphrase(count = 4) {
  const chosen = [];
  for (let i = 0; i < count; i++) {
    chosen.push(WORDS[randomInt(WORDS.length)]);
  }
  return `${chosen.join('-')}-${randomInt(90) + 10}`;
}

function analyzeStrength(pw) {
  if (!pw) return { bits: 0, label: 'Enter a password to estimate entropy.', color: '#e2e8f0', pct: 0 };
  if (COMMON_WEAK.has(pw.toLowerCase())) {
    return { bits: 5, label: 'Very Weak — commonly breached password!', color: '#dc2626', pct: 10 };
  }

  let charset = 0;
  if (/[a-z]/.test(pw)) charset += 26;
  if (/[A-Z]/.test(pw)) charset += 26;
  if (/[0-9]/.test(pw)) charset += 10;
  if (/[^a-zA-Z0-9]/.test(pw)) charset += 32;

  const bits = Math.round(pw.length * Math.log2(Math.max(charset, 1)));
  let label = 'Weak';
  let color = '#ef4444';
  if (bits >= 80) { label = 'Very Strong'; color = '#16a34a'; }
  else if (bits >= 60) { label = 'Strong'; color = '#22c55e'; }
  else if (bits >= 40) { label = 'Moderate'; color = '#f59e0b'; }

  const pct = Math.min(Math.round((bits / 100) * 100), 100);
  return { bits, label: `${label} • ~${bits} bits of entropy`, color, pct };
}

document.addEventListener('DOMContentLoaded', () => {
  const output = document.getElementById('output');
  const lengthInput = document.getElementById('length');
  const lenLabel = document.getElementById('lenLabel');
  const checkInput = document.getElementById('checkInput');
  const meterBar = document.getElementById('meterBar');
  const strengthText = document.getElementById('strengthText');
  const statusEl = document.getElementById('status');

  function showStatus(msg) {
    statusEl.textContent = msg;
    statusEl.hidden = false;
    setTimeout(() => { statusEl.hidden = true; }, 2200);
  }

  function updateStrength(pw) {
    const res = analyzeStrength(pw);
    meterBar.style.width = `${res.pct}%`;
    meterBar.style.background = res.color;
    strengthText.textContent = res.label;
  }

  function createPassword() {
    const pw = generatePassword(Number(lengthInput.value), {
      upper: document.getElementById('upper').checked,
      lower: document.getElementById('lower').checked,
      digits: document.getElementById('digits').checked,
      symbols: document.getElementById('symbols').checked
    });
    if (!pw) {
      showStatus('Select at least one character type.');
      return;
    }
    output.value = pw;
    updateStrength(pw);
  }

  lengthInput.addEventListener('input', () => {
    lenLabel.textContent = lengthInput.value;
  });
  document.getElementById('genBtn').addEventListener('click', createPassword);
  document.getElementById('phraseBtn').addEventListener('click', () => {
    const phrase = generatePassphrase(4);
    output.value = phrase;
    updateStrength(phrase);
  });
  document.getElementById('copyBtn').addEventListener('click', async () => {
    if (!output.value) return;
    await navigator.clipboard.writeText(output.value);
    showStatus('Copied to clipboard!');
  });
  checkInput.addEventListener('input', () => updateStrength(checkInput.value));

  createPassword();
});
