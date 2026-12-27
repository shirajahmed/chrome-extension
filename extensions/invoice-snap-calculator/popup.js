document.addEventListener('DOMContentLoaded', async () => {
  const currencyEl = document.getElementById('currency');
  const clientEl = document.getElementById('clientName');
  const itemsList = document.getElementById('itemsList');
  const taxEl = document.getElementById('taxPct');
  const discountEl = document.getElementById('discountPct');
  const totalsEl = document.getElementById('totals');
  const statusEl = document.getElementById('status');

  let items = [{ desc: 'Design & Development', qty: 1, rate: 500 }];

  function calc() {
    const sym = currencyEl.value;
    const subtotal = items.reduce((sum, it) => sum + (Number(it.qty) || 0) * (Number(it.rate) || 0), 0);
    const discountPct = Math.min(Math.max(Number(discountEl.value) || 0, 0), 100);
    const taxPct = Math.min(Math.max(Number(taxEl.value) || 0, 0), 100);
    const discountAmt = subtotal * (discountPct / 100);
    const taxable = subtotal - discountAmt;
    const taxAmt = taxable * (taxPct / 100);
    const total = taxable + taxAmt;

    const lines = [
      `Subtotal: ${sym}${subtotal.toFixed(2)}`,
      discountPct > 0 ? `Discount (${discountPct}%): -${sym}${discountAmt.toFixed(2)}` : null,
      taxPct > 0 ? `Tax/GST (${taxPct}%): +${sym}${taxAmt.toFixed(2)}` : null,
      `Total: ${sym}${total.toFixed(2)}`
    ].filter(Boolean);

    totalsEl.textContent = lines.join('\n');
    return { sym, subtotal, discountPct, discountAmt, taxPct, taxAmt, total };
  }

  function persist() {
    chrome.storage.local.set({
      invoiceDraft: {
        currency: currencyEl.value,
        client: clientEl.value,
        taxPct: taxEl.value,
        discountPct: discountEl.value,
        items
      }
    });
  }

  function renderItems() {
    const fragment = document.createDocumentFragment();
    items.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'item-row';

      const desc = document.createElement('input');
      desc.type = 'text';
      desc.placeholder = 'Description';
      desc.value = item.desc;
      desc.addEventListener('input', () => { item.desc = desc.value; persist(); });

      const qty = document.createElement('input');
      qty.type = 'number';
      qty.min = '0';
      qty.step = '1';
      qty.value = String(item.qty);
      qty.addEventListener('input', () => { item.qty = qty.value; calc(); persist(); });

      const rate = document.createElement('input');
      rate.type = 'number';
      rate.min = '0';
      rate.step = '0.01';
      rate.value = String(item.rate);
      rate.addEventListener('input', () => { item.rate = rate.value; calc(); persist(); });

      const del = document.createElement('button');
      del.className = 'del';
      del.textContent = '×';
      del.addEventListener('click', () => {
        items.splice(idx, 1);
        renderItems();
        calc();
        persist();
      });

      row.append(desc, qty, rate, del);
      fragment.appendChild(row);
    });
    itemsList.replaceChildren(fragment);
  }

  document.getElementById('addItemBtn').addEventListener('click', () => {
    items.push({ desc: '', qty: 1, rate: 0 });
    renderItems();
    calc();
    persist();
  });

  document.getElementById('copyBtn').addEventListener('click', async () => {
    const t = calc();
    const header = clientEl.value.trim() ? `Quote for: ${clientEl.value.trim()}\n` : 'Invoice / Quote Summary\n';
    const body = items
      .filter((i) => i.desc.trim())
      .map((i) => `- ${i.desc}: ${i.qty} x ${t.sym}${Number(i.rate).toFixed(2)} = ${t.sym}${((Number(i.qty) || 0) * (Number(i.rate) || 0)).toFixed(2)}`)
      .join('\n');
    const text = `${header}${body}\n---\n${totalsEl.textContent}`;
    await navigator.clipboard.writeText(text);
    statusEl.textContent = 'Quote copied to clipboard!';
    statusEl.hidden = false;
    setTimeout(() => { statusEl.hidden = true; }, 2200);
  });

  document.getElementById('printBtn').addEventListener('click', () => window.print());

  [currencyEl, clientEl, taxEl, discountEl].forEach((el) => {
    el.addEventListener('input', () => { calc(); persist(); });
  });

  const saved = await chrome.storage.local.get(['invoiceDraft']);
  if (saved.invoiceDraft) {
    currencyEl.value = saved.invoiceDraft.currency || '$';
    clientEl.value = saved.invoiceDraft.client || '';
    taxEl.value = saved.invoiceDraft.taxPct ?? '0';
    discountEl.value = saved.invoiceDraft.discountPct ?? '0';
    if (Array.isArray(saved.invoiceDraft.items) && saved.invoiceDraft.items.length > 0) {
      items = saved.invoiceDraft.items;
    }
  }

  renderItems();
  calc();
});
