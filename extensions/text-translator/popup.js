const select = document.getElementById("language");
const saveBtn = document.getElementById("save");
const enabledCheckbox = document.getElementById("enabled");

chrome.storage.sync.get(["language", "enabled"], (data) => {
  if (data.language) select.value = data.language;
  enabledCheckbox.checked = data.enabled !== false;
});

saveBtn.addEventListener("click", () => {
  chrome.storage.sync.set({ 
    language: select.value,
    enabled: enabledCheckbox.checked
  });
  window.close();
});
