function fillActiveForm(mode, domain) {
  const safeDomain = (domain || 'example.com').replace(/[^a-zA-Z0-9.-]/g, '') || 'example.com';

  function setNativeValue(el, value) {
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (setter) setter.call(el, value);
    else el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function isVisible(el) {
    const style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden' && !el.disabled && !el.readOnly;
  }

  const fields = Array.from(document.querySelectorAll('input, textarea, select')).filter(isVisible);
  let touched = 0;
  const ts = Date.now().toString().slice(-4);

  const longStr = 'QA_BOUNDARY_'.repeat(12).slice(0, 120);
  const unicodeStr = 'Zoë O’Connor — 日本語 / العربية 🚀';
  const probeStr = `O'Reilly & Co. <b>probe</b> "test"`;

  for (const el of fields) {
    const tag = el.tagName.toLowerCase();
    const type = (el.getAttribute('type') || 'text').toLowerCase();
    const hint = `${el.name || ''} ${el.id || ''} ${el.placeholder || ''} ${el.getAttribute('aria-label') || ''}`.toLowerCase();

    if (mode === 'clear') {
      if (type === 'checkbox' || type === 'radio') {
        el.checked = false;
        el.dispatchEvent(new Event('change', { bubbles: true }));
      } else if (tag === 'select') {
        el.selectedIndex = 0;
        el.dispatchEvent(new Event('change', { bubbles: true }));
      } else if (type !== 'submit' && type !== 'button' && type !== 'hidden' && type !== 'file') {
        setNativeValue(el, '');
      }
      touched += 1;
      continue;
    }

    if (['submit', 'button', 'reset', 'hidden', 'file', 'image'].includes(type)) continue;

    if (tag === 'select') {
      if (el.options.length > 1) {
        el.selectedIndex = mode === 'boundary' ? el.options.length - 1 : 1;
        el.dispatchEvent(new Event('change', { bubbles: true }));
        touched += 1;
      }
      continue;
    }

    if (type === 'checkbox') {
      el.checked = true;
      el.dispatchEvent(new Event('change', { bubbles: true }));
      touched += 1;
      continue;
    }
    if (type === 'radio') continue;

    let value = '';
    if (type === 'email' || hint.includes('email')) {
      value = mode === 'boundary' ? `very.long.boundary.test.${ts}@${safeDomain}` : `qa.tester+${ts}@${safeDomain}`;
    } else if (type === 'url' || hint.includes('url') || hint.includes('website')) {
      value = mode === 'boundary' ? `https://${safeDomain}/path/with?a=1&b=2#section` : `https://${safeDomain}`;
    } else if (type === 'tel' || hint.includes('phone') || hint.includes('tel')) {
      value = mode === 'boundary' ? '+1 (000) 555-0199' : '555-010-2026';
    } else if (type === 'number') {
      value = mode === 'boundary' ? '0' : '42';
    } else if (type === 'date') {
      value = mode === 'boundary' ? '1999-12-31' : '2026-01-15';
    } else if (type === 'password') {
      value = mode === 'boundary' ? `P@ss!${unicodeStr.slice(0, 6)}#99` : 'QaTest!Pass2026';
    } else if (tag === 'textarea' || hint.includes('message') || hint.includes('comment') || hint.includes('bio')) {
      value = mode === 'boundary' ? `${longStr} ${unicodeStr}` : mode === 'probe' ? probeStr : 'Synthetic QA test message generated locally.';
    } else if (hint.includes('first')) {
      value = mode === 'boundary' ? unicodeStr : mode === 'probe' ? probeStr : 'Alex';
    } else if (hint.includes('last')) {
      value = mode === 'boundary' ? longStr.slice(0, 40) : mode === 'probe' ? `O'Connor` : 'Rivera';
    } else if (hint.includes('name')) {
      value = mode === 'boundary' ? unicodeStr : mode === 'probe' ? probeStr : 'Alex Rivera';
    } else if (hint.includes('zip') || hint.includes('postal')) {
      value = '94105';
    } else if (hint.includes('company') || hint.includes('org')) {
      value = mode === 'probe' ? `Acme & Sons "QA"` : 'Acme Testing Labs';
    } else {
      value = mode === 'boundary' ? unicodeStr : mode === 'probe' ? probeStr : `Test Value ${ts}`;
    }

    const maxLen = el.maxLength > 0 ? el.maxLength : 0;
    setNativeValue(el, maxLen > 0 ? value.slice(0, maxLen) : value);
    touched += 1;
  }

  return touched;
}

document.addEventListener('DOMContentLoaded', async () => {
  const emailDomainInput = document.getElementById('emailDomain');
  const statusEl = document.getElementById('status');

  const stored = await chrome.storage.local.get(['qaEmailDomain']);
  if (stored.qaEmailDomain) emailDomainInput.value = stored.qaEmailDomain;

  emailDomainInput.addEventListener('input', () => {
    chrome.storage.local.set({ qaEmailDomain: emailDomainInput.value.trim() });
  });

  function showStatus(msg) {
    statusEl.textContent = msg;
    statusEl.hidden = false;
  }

  async function run(mode) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !tab.url || (!tab.url.startsWith('http://') && !tab.url.startsWith('https://'))) {
      showStatus('Open an http/https page with a form.');
      return;
    }

    try {
      const [{ result }] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: fillActiveForm,
        args: [mode, emailDomainInput.value.trim()]
      });
      showStatus(mode === 'clear' ? `Cleared ${result} field(s).` : `Filled ${result} field(s) (${mode}).`);
    } catch (err) {
      showStatus(`Error: ${err.message}`);
    }
  }

  document.getElementById('realisticBtn').addEventListener('click', () => run('realistic'));
  document.getElementById('boundaryBtn').addEventListener('click', () => run('boundary'));
  document.getElementById('probeBtn').addEventListener('click', () => run('probe'));
  document.getElementById('clearBtn').addEventListener('click', () => run('clear'));
});
