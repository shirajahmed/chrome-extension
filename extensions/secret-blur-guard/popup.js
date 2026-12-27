function runSecretAction(mode, opts) {
  const BLUR_STYLE_ID = '__secret_blur_guard_style__';
  const BLUR_CLASS = '__secret_blur_guard_masked__';

  if (mode === 'unblur') {
    document.querySelectorAll(`.${BLUR_CLASS}`).forEach((el) => {
      el.classList.remove(BLUR_CLASS);
    });
    const styleEl = document.getElementById(BLUR_STYLE_ID);
    if (styleEl) styleEl.remove();
    return { cleared: true, findings: [], blurredCount: 0 };
  }

  const patterns = [];
  if (opts.secrets) {
    patterns.push(
      { label: 'AWS Access Key', category: 'secret', re: /AKIA[0-9A-Z]{16}/g },
      { label: 'GitHub Token', category: 'secret', re: /gh[pousr]_[A-Za-z0-9_]{20,}/g },
      { label: 'Stripe Key', category: 'secret', re: /(sk|pk)_(live|test)_[A-Za-z0-9]{16,}/g },
      { label: 'Google API Key', category: 'secret', re: /AIza[0-9A-Za-z\-_]{35}/g },
      { label: 'Slack Token', category: 'secret', re: /xox[baprs]-[0-9A-Za-z-]{10,}/g },
      { label: 'JWT Token', category: 'secret', re: /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g }
    );
  }
  if (opts.pii) {
    patterns.push(
      { label: 'Email Address', category: 'pii', re: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g },
      { label: 'Phone Number', category: 'pii', re: /(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g }
    );
  }

  function maskValue(val) {
    if (val.length <= 6) return '••••••';
    return `${val.slice(0, 3)}••••${val.slice(-3)}`;
  }

  if (mode === 'blur' && !document.getElementById(BLUR_STYLE_ID)) {
    const style = document.createElement('style');
    style.id = BLUR_STYLE_ID;
    style.textContent = `.${BLUR_CLASS} { filter: blur(6px) !important; user-select: none !important; transition: filter 0.15s ease; }`;
    document.head.appendChild(style);
  }

  const findings = [];
  const seen = new Set();
  const elementsToBlur = new Set();

  if (opts.inputs) {
    const sensitiveInputs = document.querySelectorAll(
      'input[type="password"], input[name*="token" i], input[name*="secret" i], input[name*="key" i]'
    );
    sensitiveInputs.forEach((inp) => {
      if (inp.value && inp.value.trim().length > 0) {
        findings.push({ type: 'Sensitive Input', category: 'secret', masked: `input (${inp.name || inp.type})` });
        elementsToBlur.add(inp);
      }
    });
  }

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => {
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      const tag = parent.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') return NodeFilter.FILTER_REJECT;
      return node.nodeValue && node.nodeValue.trim().length >= 8
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_SKIP;
    }
  });

  let node;
  let scannedNodes = 0;
  while ((node = walker.nextNode()) && scannedNodes < 2500) {
    scannedNodes += 1;
    const text = node.nodeValue;
    for (const p of patterns) {
      p.re.lastIndex = 0;
      const matches = text.match(p.re);
      if (!matches) continue;
      for (const m of matches) {
        const key = `${p.label}:${m}`;
        if (!seen.has(key) && findings.length < 60) {
          seen.add(key);
          findings.push({ type: p.label, category: p.category, masked: maskValue(m) });
        }
        if (node.parentElement) elementsToBlur.add(node.parentElement);
      }
    }
  }

  if (mode === 'blur') {
    elementsToBlur.forEach((el) => el.classList.add(BLUR_CLASS));
  }

  return {
    cleared: false,
    findings,
    blurredCount: mode === 'blur' ? elementsToBlur.size : 0
  };
}

document.addEventListener('DOMContentLoaded', () => {
  const countBadge = document.getElementById('countBadge');
  const statusEl = document.getElementById('status');
  const findingsList = document.getElementById('findingsList');

  function getOpts() {
    return {
      secrets: document.getElementById('optSecrets').checked,
      pii: document.getElementById('optPii').checked,
      inputs: document.getElementById('optInputs').checked
    };
  }

  function showStatus(msg) {
    statusEl.textContent = msg;
    statusEl.hidden = false;
  }

  async function execute(mode) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !tab.url || (!tab.url.startsWith('http://') && !tab.url.startsWith('https://'))) {
      showStatus('Open an http/https webpage to scan.');
      return;
    }

    try {
      const [{ result }] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: runSecretAction,
        args: [mode, getOpts()]
      });

      if (result.cleared) {
        countBadge.textContent = 'Restored';
        countBadge.className = 'badge';
        findingsList.replaceChildren();
        showStatus('All blurs removed from the page.');
        return;
      }

      const count = result.findings.length;
      countBadge.textContent = `${count} found`;
      countBadge.className = `badge ${count > 0 ? 'alert' : 'safe'}`;

      if (mode === 'blur') {
        showStatus(`Blurred ${result.blurredCount} element(s) on the page.`);
      } else {
        showStatus(count > 0 ? 'Click "Blur Matches" before sharing your screen.' : 'No exposed secrets or PII detected.');
      }

      if (count === 0) {
        const empty = document.createElement('div');
        empty.className = 'empty';
        empty.textContent = 'Clean! No matches found.';
        findingsList.replaceChildren(empty);
        return;
      }

      const fragment = document.createDocumentFragment();
      result.findings.forEach((f) => {
        const card = document.createElement('div');
        card.className = `card ${f.category}`;
        const t = document.createElement('div');
        t.className = 'card-type';
        t.textContent = f.type;
        const m = document.createElement('div');
        m.className = 'card-mask';
        m.textContent = f.masked;
        card.append(t, m);
        fragment.appendChild(card);
      });
      findingsList.replaceChildren(fragment);
    } catch (err) {
      showStatus(`Error: ${err.message}`);
    }
  }

  document.getElementById('scanBtn').addEventListener('click', () => execute('scan'));
  document.getElementById('blurBtn').addEventListener('click', () => execute('blur'));
  document.getElementById('unblurBtn').addEventListener('click', () => execute('unblur'));
  execute('scan');
});
