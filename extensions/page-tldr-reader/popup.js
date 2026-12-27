function extractArticleText() {
  const main =
    document.querySelector('article') ||
    document.querySelector('main') ||
    document.body;
  const paragraphs = Array.from(main.querySelectorAll('p'))
    .map((p) => (p.innerText || '').trim())
    .filter((t) => t.length >= 40);
  const text = paragraphs.length > 0 ? paragraphs.join(' ') : (main.innerText || '');
  return {
    title: document.title || '',
    text: text.slice(0, 40000)
  };
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'from', 'your', 'have', 'more', 'will',
  'about', 'they', 'their', 'there', 'what', 'when', 'where', 'which', 'would', 'could',
  'should', 'into', 'than', 'then', 'them', 'been', 'were', 'also', 'just', 'like',
  'only', 'over', 'such', 'some', 'very', 'after', 'before', 'other', 'because', 'while'
]);

function summarizeText(rawText, bulletCount) {
  const wordsAll = rawText.split(/\s+/).filter(Boolean);
  const readingMinutes = Math.max(1, Math.round(wordsAll.length / 220));

  const sentences = rawText
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 45 && s.length <= 320);

  if (sentences.length === 0) {
    return { readingMinutes, keywords: [], bullets: ['Not enough article text found on this page.'] };
  }

  const freq = new Map();
  for (const w of rawText.toLowerCase().match(/[a-z]{4,}/g) || []) {
    if (STOP_WORDS.has(w)) continue;
    freq.set(w, (freq.get(w) || 0) + 1);
  }

  const keywords = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([word]) => word);

  const scored = sentences.map((sentence, idx) => {
    const terms = sentence.toLowerCase().match(/[a-z]{4,}/g) || [];
    let score = 0;
    for (const t of terms) {
      if (!STOP_WORDS.has(t)) score += freq.get(t) || 0;
    }
    score = terms.length > 0 ? score / Math.sqrt(terms.length) : 0;
    if (idx === 0) score *= 1.2; // Slight boost for lead sentence
    return { sentence, idx, score };
  });

  const top = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, bulletCount)
    .sort((a, b) => a.idx - b.idx)
    .map((item) => item.sentence);

  return { readingMinutes, keywords, bullets: top };
}

document.addEventListener('DOMContentLoaded', () => {
  const readTimeEl = document.getElementById('readTime');
  const keywordsEl = document.getElementById('keywords');
  const summaryList = document.getElementById('summaryList');
  const bulletCountEl = document.getElementById('bulletCount');
  const statusEl = document.getElementById('status');

  let lastBullets = [];

  async function runSummary() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !tab.url || (!tab.url.startsWith('http://') && !tab.url.startsWith('https://'))) {
      summaryList.replaceChildren();
      const li = document.createElement('li');
      li.textContent = 'Open an article webpage to summarize.';
      summaryList.appendChild(li);
      return;
    }

    try {
      const [{ result }] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: extractArticleText
      });

      const summary = summarizeText(result.text, Number(bulletCountEl.value));
      readTimeEl.textContent = `${summary.readingMinutes} min read`;
      lastBullets = summary.bullets;

      keywordsEl.replaceChildren(
        ...summary.keywords.map((kw) => {
          const span = document.createElement('span');
          span.className = 'chip';
          span.textContent = `#${kw}`;
          return span;
        })
      );

      summaryList.replaceChildren(
        ...summary.bullets.map((sentence) => {
          const li = document.createElement('li');
          li.textContent = sentence;
          return li;
        })
      );
    } catch (err) {
      summaryList.replaceChildren();
      const li = document.createElement('li');
      li.textContent = `Could not summarize page: ${err.message}`;
      summaryList.appendChild(li);
    }
  }

  document.getElementById('summarizeBtn').addEventListener('click', runSummary);
  document.getElementById('copyBtn').addEventListener('click', async () => {
    if (lastBullets.length === 0) return;
    await navigator.clipboard.writeText(lastBullets.map((b) => `• ${b}`).join('\n'));
    statusEl.textContent = 'Summary copied to clipboard!';
    statusEl.hidden = false;
    setTimeout(() => { statusEl.hidden = true; }, 2200);
  });

  runSummary();
});
