function inspectPageSecurity() {
  const suspiciousTlds = new Set(['.zip', '.mov', '.xyz', '.top', '.gq', '.ml', '.cf', '.tk', '.click', '.rest']);
  const shorteners = new Set(['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'rb.gy', 'is.gd', 'cutt.ly']);
  const findings = [];
  let riskScore = 0;

  const pageUrl = window.location.href;
  const pageHost = window.location.hostname;

  if (window.location.protocol === 'http:') {
    riskScore += 25;
    findings.push({
      level: 'high',
      title: 'Unencrypted HTTP page',
      detail: pageUrl
    });
  }

  if (pageHost.includes('xn--')) {
    riskScore += 35;
    findings.push({
      level: 'high',
      title: 'Punycode (homoglyph risk) domain',
      detail: pageHost
    });
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(pageHost)) {
    riskScore += 25;
    findings.push({
      level: 'high',
      title: 'Page served from raw IP address',
      detail: pageHost
    });
  }

  // Password inputs on HTTP or cross-origin form actions
  const forms = Array.from(document.querySelectorAll('form'));
  forms.forEach((form) => {
    const hasPassword = Boolean(form.querySelector('input[type="password"]'));
    const action = form.getAttribute('action') || '';
    if (hasPassword && window.location.protocol === 'http:') {
      riskScore += 40;
      findings.push({
        level: 'high',
        title: 'Password field on insecure HTTP page',
        detail: action || pageUrl
      });
    }
    if (hasPassword && action.startsWith('http://')) {
      riskScore += 40;
      findings.push({
        level: 'high',
        title: 'Password form submits over HTTP',
        detail: action
      });
    }
  });

  // Analyze links
  const links = Array.from(document.querySelectorAll('a[href]'));
  let externalCount = 0;
  let flaggedLinks = 0;

  for (const a of links.slice(0, 500)) {
    let parsed;
    try {
      parsed = new URL(a.getAttribute('href'), pageUrl);
    } catch {
      continue;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') continue;

    if (parsed.hostname !== pageHost) externalCount += 1;

    const host = parsed.hostname.toLowerCase();
    const text = (a.textContent || '').trim();

    if (host.includes('xn--')) {
      flaggedLinks += 1;
      riskScore += 10;
      findings.push({ level: 'high', title: 'Punycode link', detail: parsed.href });
    }

    for (const tld of suspiciousTlds) {
      if (host.endsWith(tld)) {
        flaggedLinks += 1;
        riskScore += 5;
        findings.push({ level: 'medium', title: `Risky TLD (${tld})`, detail: parsed.href });
        break;
      }
    }

    if (shorteners.has(host)) {
      flaggedLinks += 1;
      riskScore += 3;
      findings.push({ level: 'medium', title: `Shortened URL (${host})`, detail: parsed.href });
    }

    // Mismatched displayed URL vs actual href
    if (/^https?:\/\/\S+/i.test(text)) {
      try {
        const displayed = new URL(text);
        if (displayed.hostname.toLowerCase() !== host) {
          flaggedLinks += 1;
          riskScore += 20;
          findings.push({
            level: 'high',
            title: 'Deceptive link text mismatch',
            detail: `Displays ${displayed.hostname}, actually links to ${host}`
          });
        }
      } catch {
        // Ignore non-URL text
      }
    }
  }

  return {
    pageHost,
    protocol: window.location.protocol,
    totalLinks: links.length,
    externalCount,
    flaggedLinks,
    riskScore: Math.min(riskScore, 100),
    findings: findings.slice(0, 40)
  };
}

document.addEventListener('DOMContentLoaded', () => {
  const riskBadge = document.getElementById('riskBadge');
  const summaryEl = document.getElementById('summary');
  const findingsList = document.getElementById('findingsList');

  async function scan() {
    riskBadge.textContent = 'Scanning...';
    riskBadge.className = 'badge';
    findingsList.replaceChildren();

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !tab.url || (!tab.url.startsWith('http://') && !tab.url.startsWith('https://'))) {
      riskBadge.textContent = 'N/A';
      summaryEl.textContent = 'Open an http/https webpage to run a security scan.';
      return;
    }

    try {
      const [{ result }] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: inspectPageSecurity
      });

      const level = result.riskScore >= 40 ? 'high' : result.riskScore >= 15 ? 'medium' : 'low';
      riskBadge.textContent = `${level.toUpperCase()} (${result.riskScore}/100)`;
      riskBadge.className = `badge ${level}`;

      summaryEl.textContent =
        `Host: ${result.pageHost} (${result.protocol})\n` +
        `Scanned ${result.totalLinks} links (${result.externalCount} external, ${result.flaggedLinks} flagged).`;

      if (result.findings.length === 0) {
        const ok = document.createElement('div');
        ok.className = 'finding low';
        const t = document.createElement('div');
        t.className = 'finding-title';
        t.textContent = 'No phishing signals detected';
        const d = document.createElement('div');
        d.className = 'finding-detail';
        d.textContent = 'This page uses HTTPS with no suspicious links or insecure password forms.';
        ok.append(t, d);
        findingsList.replaceChildren(ok);
        return;
      }

      const fragment = document.createDocumentFragment();
      result.findings.forEach((f) => {
        const card = document.createElement('div');
        card.className = `finding ${f.level}`;

        const t = document.createElement('div');
        t.className = 'finding-title';
        t.textContent = f.title;

        const d = document.createElement('div');
        d.className = 'finding-detail';
        d.textContent = f.detail;

        card.append(t, d);
        fragment.appendChild(card);
      });
      findingsList.replaceChildren(fragment);
    } catch (err) {
      riskBadge.textContent = 'Error';
      summaryEl.textContent = `Could not scan this page: ${err.message}`;
    }
  }

  document.getElementById('rescanBtn').addEventListener('click', scan);
  scan();
});
