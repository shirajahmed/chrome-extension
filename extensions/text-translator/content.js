let tooltip = null;

document.addEventListener("mouseup", async (e) => {
  const text = window.getSelection().toString().trim();
  if (!text) {
    removeTooltip();
    return;
  }

  const { enabled } = await chrome.storage.sync.get("enabled");
  if (!enabled) return;

  const range = window.getSelection().getRangeAt(0);
  const rect = range.getBoundingClientRect();

  showTooltip(rect, "loading");

  try {
    const { language, backendUrl } = await chrome.storage.sync.get(["language", "backendUrl"]);
    const apiUrl = backendUrl || "https://translator-backend-2t90.onrender.com/translate";
    const res = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, targetLang: language || "Hindi" }),
    });

    const data = await res.json();
    if (data.error) throw new Error(data.error);
    showTooltip(rect, "success", data.translatedText);
  } catch (err) {
    showTooltip(rect, "error", err.message);
  }
});

document.addEventListener("mousedown", (e) => {
  if (tooltip && !tooltip.contains(e.target)) removeTooltip();
});

const SPIN_STYLE_ID = "text-translator-spin-style";

function ensureSpinStyle() {
  if (document.getElementById(SPIN_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = SPIN_STYLE_ID;
  style.textContent = "@keyframes spin{to{transform:rotate(360deg)}}";
  document.head.appendChild(style);
}

function showTooltip(rect, state, text = "") {
  removeTooltip();
  ensureSpinStyle();

  tooltip = document.createElement("div");
  tooltip.style.cssText = `position:absolute;background:#1f2937;color:#fff;padding:12px;border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,0.3);z-index:999999;max-width:300px;font-size:14px;line-height:1.5;`;
  tooltip.style.left = `${window.scrollX + rect.left}px`;
  tooltip.style.top = `${window.scrollY + rect.bottom + 8}px`;

  if (state === "loading") {
    const row = document.createElement("div");
    row.style.cssText = "display:flex;align-items:center;gap:8px";
    const spinner = document.createElement("div");
    spinner.style.cssText = "width:16px;height:16px;border:2px solid #3b82f6;border-top-color:transparent;border-radius:50%;animation:spin 0.6s linear infinite";
    row.append(spinner, document.createTextNode("Translating..."));
    tooltip.appendChild(row);
  } else if (state === "error") {
    const errDiv = document.createElement("div");
    errDiv.style.color = "#ef4444";
    errDiv.textContent = `❌ ${text}`;
    tooltip.appendChild(errDiv);
  } else {
    const textDiv = document.createElement("div");
    textDiv.textContent = text;
    const copyBtn = document.createElement("button");
    copyBtn.style.cssText = "margin-top:8px;padding:4px 12px;background:#3b82f6;border:none;border-radius:4px;color:#fff;cursor:pointer;font-size:12px";
    copyBtn.textContent = "Copy";
    copyBtn.onclick = () => {
      navigator.clipboard.writeText(text);
      copyBtn.textContent = "✓ Copied";
    };
    tooltip.append(textDiv, copyBtn);
  }

  document.body.appendChild(tooltip);
}

function removeTooltip() {
  if (tooltip) {
    tooltip.remove();
    tooltip = null;
  }
}
