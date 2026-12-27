const DEFAULT_BACKEND_URL = "https://translator-backend-2t90.onrender.com/translate";
const select = document.getElementById("language");
const backendUrlInput = document.getElementById("backendUrl");
const saveBtn = document.getElementById("save");
const enabledCheckbox = document.getElementById("enabled");

chrome.storage.sync.get(["language", "enabled", "backendUrl"], (data) => {
  if (data.language) select.value = data.language;
  enabledCheckbox.checked = data.enabled !== false;
  backendUrlInput.value = data.backendUrl || DEFAULT_BACKEND_URL;
});

saveBtn.addEventListener("click", () => {
  const candidate = backendUrlInput.value.trim() || DEFAULT_BACKEND_URL;
  const isAllowed = candidate.startsWith("https://") || candidate.startsWith("http://localhost:") || candidate.startsWith("http://127.0.0.1:");
  if (!isAllowed) {
    backendUrlInput.setCustomValidity("Backend URL must start with https:// or http://localhost:");
    backendUrlInput.reportValidity();
    return;
  }
  backendUrlInput.setCustomValidity("");

  chrome.storage.sync.set({
    language: select.value,
    enabled: enabledCheckbox.checked,
    backendUrl: candidate
  });
  window.close();
});
