function auditPageSEO() {
  const getMeta = (sel) => document.querySelector(sel)?.getAttribute('content')?.trim() || '';
  const title = (document.title || '').trim();
  const description = getMeta('meta[name="description"]');
  const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '';
  const robots = getMeta('meta[name="robots"]');
  const ogTitle = getMeta('meta[property="og:title"]');
  const ogImage = getMeta('meta[property="og:image"]');
  const twitterCard = getMeta('meta[name="twitter:card"]');

  const h1Count = document.querySelectorAll('h1').length;
  const h2Count = document.querySelectorAll('h2').length;
  const h3Count = document.querySelectorAll('h3').length;

  const imgs = Array.from(document.querySelectorAll('img'));
  const missingAlt = imgs.filter((img) => !img.getAttribute('alt')?.trim()).length;

  const jsonLdCount = document.querySelectorAll('script[type="application/ld+json"]').length;

  const checks = [];
  let score = 0;

  // Title (20 pts)
  if (title.length >= 30 && title.length <= 65) {
    score += 20;
    checks.push({ status: 'ok', label: `Title (${title.length} chars)`, value: title });
  } else if (title.length > 0) {
    score += 10;
    checks.push({ status: 'warn', label: `Title length suboptimal (${title.length} chars, ideal 30–65)`, value: title });
  } else {
    checks.push({ status: 'bad', label: 'Title missing', value: 'Add a <title> tag.' });
  }

  // Meta description (20 pts)
  if (description.length >= 70 && description.length <= 165) {
    score += 20;
    checks.push({ status: 'ok', label: `Meta Description (${description.length} chars)`, value: description });
  } else if (description.length > 0) {
    score += 10;
    checks.push({ status: 'warn', label: `Meta Description suboptimal (${description.length} chars, ideal 70–165)`, value: description });
  } else {
    checks.push({ status: 'bad', label: 'Meta Description missing', value: 'Add <meta name="description" content="...">' });
  }

  // H1 (15 pts)
  if (h1Count === 1) {
    score += 15;
    checks.push({ status: 'ok', label: 'Headings', value: `H1: ${h1Count}, H2: ${h2Count}, H3: ${h3Count}` });
  } else {
    score += h1Count > 1 ? 8 : 0;
    checks.push({ status: h1Count === 0 ? 'bad' : 'warn', label: `Headings (expected 1 H1, found ${h1Count})`, value: `H1: ${h1Count}, H2: ${h2Count}, H3: ${h3Count}` });
  }

  // Canonical (10 pts)
  if (canonical) {
    score += 10;
    checks.push({ status: 'ok', label: 'Canonical URL', value: canonical });
  } else {
    checks.push({ status: 'warn', label: 'Canonical URL missing', value: 'Recommended to avoid duplicate content.' });
  }

  // Social tags (15 pts)
  if (ogTitle && ogImage) {
    score += 15;
    checks.push({ status: 'ok', label: 'Social Cards (OpenGraph)', value: `og:title ✓, og:image ✓, twitter:card: ${twitterCard || 'missing'}` });
  } else {
    checks.push({ status: 'warn', label: 'OpenGraph incomplete', value: `og:title: ${ogTitle ? '✓' : 'missing'}, og:image: ${ogImage ? '✓' : 'missing'}` });
  }

  // Images alt (10 pts)
  if (imgs.length === 0 || missingAlt === 0) {
    score += 10;
    checks.push({ status: 'ok', label: 'Image Alt Text', value: `${imgs.length} images, all have alt text` });
  } else {
    checks.push({ status: 'warn', label: 'Missing Image Alt Text', value: `${missingAlt} of ${imgs.length} images missing alt` });
  }

  // Structured data (10 pts)
  if (jsonLdCount > 0) {
    score += 10;
    checks.push({ status: 'ok', label: 'Structured Data (JSON-LD)', value: `${jsonLdCount} schema block(s) found` });
  } else {
    checks.push({ status: 'warn', label: 'Structured Data (JSON-LD)', value: 'None detected' });
  }

  if (robots) {
    checks.push({ status: robots.includes('noindex') ? 'bad' : 'ok', label: 'Robots Directive', value: robots });
  }

  return { score, checks };
}

document.addEventListener('DOMContentLoaded', async () => {
  const scoreBadge = document.getElementById('scoreBadge');
  const reportEl = document.getElementById('report');
  const statusEl = document.getElementById('status');
  let reportText = '';

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url || (!tab.url.startsWith('http://') && !tab.url.startsWith('https://'))) {
    scoreBadge.textContent = 'N/A';
    reportEl.textContent = 'Open an http/https webpage to run an SEO audit.';
    return;
  }

  try {
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: auditPageSEO
    });

    scoreBadge.textContent = `${result.score}/100`;
    scoreBadge.className = `badge ${result.score >= 80 ? 'good' : result.score >= 50 ? 'warn' : 'bad'}`;

    reportText = [`SEO Score: ${result.score}/100 (${tab.url})`]
      .concat(result.checks.map((c) => `[${c.status.toUpperCase()}] ${c.label}: ${c.value}`))
      .join('\n');

    const fragment = document.createDocumentFragment();
    result.checks.forEach((c) => {
      const card = document.createElement('div');
      card.className = `row-card ${c.status}`;
      const label = document.createElement('div');
      label.className = 'label';
      label.textContent = c.label;
      const val = document.createElement('div');
      val.className = 'value';
      val.textContent = c.value;
      card.append(label, val);
      fragment.appendChild(card);
    });
    reportEl.replaceChildren(fragment);
  } catch (err) {
    scoreBadge.textContent = 'Error';
    reportEl.textContent = `Could not inspect page: ${err.message}`;
  }

  document.getElementById('copyBtn').addEventListener('click', async () => {
    if (!reportText) return;
    await navigator.clipboard.writeText(reportText);
    statusEl.textContent = 'SEO audit report copied!';
    statusEl.hidden = false;
    setTimeout(() => { statusEl.hidden = true; }, 2200);
  });
});
