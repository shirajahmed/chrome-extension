function extractPageTables() {
  const tables = Array.from(document.querySelectorAll('table'));
  return tables
    .map((table, index) => {
      const rows = Array.from(table.querySelectorAll('tr'))
        .map((tr) =>
          Array.from(tr.querySelectorAll('th, td')).map((cell) =>
            (cell.innerText || cell.textContent || '').replace(/\s+/g, ' ').trim()
          )
        )
        .filter((r) => r.some((cell) => cell.length > 0));

      if (rows.length === 0) return null;
      const colCount = Math.max(...rows.map((r) => r.length));
      const preview = rows[0].slice(0, 3).join(' | ');
      return {
        index,
        label: `Table #${index + 1} (${rows.length}×${colCount}) — ${preview.slice(0, 36)}`,
        rows
      };
    })
    .filter(Boolean)
    .slice(0, 30);
}

// Neutralize CSV formula injection (Excel/Sheets)
function csvCell(val) {
  let s = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  return `"${s.replace(/"/g, '""')}"`;
}

function toCSV(rows) {
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
}

function toJSON(rows) {
  if (rows.length === 0) return '[]';
  const headers = rows[0].map((h, i) => h || `col_${i + 1}`);
  const data = rows.slice(1).map((row) => {
    const obj = {};
    headers.forEach((h, i) => { obj[h] = row[i] ?? ''; });
    return obj;
  });
  return JSON.stringify(data, null, 2);
}

function toMarkdown(rows) {
  if (rows.length === 0) return '';
  const esc = (s) => String(s ?? '').replace(/\|/g, '\\|');
  const colCount = Math.max(...rows.map((r) => r.length));
  const normalize = (r) => Array.from({ length: colCount }, (_, i) => esc(r[i] ?? ''));
  const head = normalize(rows[0]);
  const sep = head.map(() => '---');
  const body = rows.slice(1).map(normalize);
  return [
    `| ${head.join(' | ')} |`,
    `| ${sep.join(' | ')} |`,
    ...body.map((r) => `| ${r.join(' | ')} |`)
  ].join('\n');
}

function downloadFile(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

document.addEventListener('DOMContentLoaded', async () => {
  const badgeEl = document.getElementById('tableBadge');
  const selectEl = document.getElementById('tableSelect');
  const previewEl = document.getElementById('preview');
  const statusEl = document.getElementById('status');

  let tables = [];

  function showStatus(msg) {
    statusEl.textContent = msg;
    statusEl.hidden = false;
    setTimeout(() => { statusEl.hidden = true; }, 2500);
  }

  function getSelectedRows() {
    const idx = Number(selectEl.value);
    return tables[idx]?.rows || [];
  }

  function renderPreview() {
    const rows = getSelectedRows();
    if (rows.length === 0) {
      previewEl.textContent = 'No data rows in selected table.';
      return;
    }
    const sample = rows.slice(0, 8);
    previewEl.textContent = toMarkdown(sample) + (rows.length > 8 ? `\n... (+${rows.length - 8} more rows)` : '');
  }

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url || (!tab.url.startsWith('http://') && !tab.url.startsWith('https://'))) {
    previewEl.textContent = 'Open an http/https webpage with HTML tables.';
    return;
  }

  try {
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractPageTables
    });
    tables = Array.isArray(result) ? result : [];
    badgeEl.textContent = `${tables.length} table${tables.length === 1 ? '' : 's'}`;

    if (tables.length === 0) {
      previewEl.textContent = 'No HTML <table> elements found on this page.';
      return;
    }

    tables.forEach((t, i) => {
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = t.label;
      selectEl.appendChild(opt);
    });
    selectEl.addEventListener('change', renderPreview);
    renderPreview();
  } catch (err) {
    previewEl.textContent = `Could not inspect page: ${err.message}`;
  }

  document.getElementById('csvBtn').addEventListener('click', () => {
    const rows = getSelectedRows();
    if (rows.length === 0) return;
    downloadFile(toCSV(rows), `table-${Number(selectEl.value) + 1}.csv`, 'text/csv;charset=utf-8');
    showStatus('CSV downloaded (formula-injection protected).');
  });

  document.getElementById('jsonBtn').addEventListener('click', () => {
    const rows = getSelectedRows();
    if (rows.length === 0) return;
    downloadFile(toJSON(rows), `table-${Number(selectEl.value) + 1}.json`, 'application/json');
    showStatus('JSON downloaded.');
  });

  document.getElementById('mdBtn').addEventListener('click', () => {
    const rows = getSelectedRows();
    if (rows.length === 0) return;
    downloadFile(toMarkdown(rows), `table-${Number(selectEl.value) + 1}.md`, 'text/markdown;charset=utf-8');
    showStatus('Markdown downloaded.');
  });

  document.getElementById('copyCsvBtn').addEventListener('click', async () => {
    const rows = getSelectedRows();
    if (rows.length === 0) return;
    await navigator.clipboard.writeText(toCSV(rows));
    showStatus('CSV copied to clipboard!');
  });

  document.getElementById('copyMdBtn').addEventListener('click', async () => {
    const rows = getSelectedRows();
    if (rows.length === 0) return;
    await navigator.clipboard.writeText(toMarkdown(rows));
    showStatus('Markdown table copied!');
  });
});
