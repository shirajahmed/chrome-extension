const DEFAULT_PET = {
  name: 'Mochi',
  hunger: 80,
  energy: 80,
  xp: 0,
  level: 1,
  lastUpdated: Date.now()
};

function clamp(n) {
  return Math.max(0, Math.min(100, Math.round(n)));
}

document.addEventListener('DOMContentLoaded', async () => {
  const petNameEl = document.getElementById('petName');
  const levelBadge = document.getElementById('levelBadge');
  const petEmoji = document.getElementById('petEmoji');
  const moodText = document.getElementById('moodText');
  const hungerBar = document.getElementById('hungerBar');
  const energyBar = document.getElementById('energyBar');
  const xpBar = document.getElementById('xpBar');
  const nameInput = document.getElementById('nameInput');

  const stored = await chrome.storage.local.get(['zenPet']);
  const pet = { ...DEFAULT_PET, ...(stored.zenPet || {}) };

  // Gentle time-based decay (max 30 points per open)
  const hoursElapsed = Math.min((Date.now() - pet.lastUpdated) / 3_600_000, 12);
  if (hoursElapsed > 0.25) {
    pet.hunger = clamp(pet.hunger - hoursElapsed * 2.5);
    pet.energy = clamp(pet.energy - hoursElapsed * 1.5);
    pet.lastUpdated = Date.now();
  }

  function bounce() {
    petEmoji.classList.add('bounce');
    setTimeout(() => petEmoji.classList.remove('bounce'), 220);
  }

  function saveAndRender(customMood) {
    while (pet.xp >= 100) {
      pet.xp -= 100;
      pet.level += 1;
    }
    pet.lastUpdated = Date.now();
    chrome.storage.local.set({ zenPet: pet });

    petNameEl.textContent = pet.name;
    levelBadge.textContent = `Lv. ${pet.level}`;
    hungerBar.style.width = `${pet.hunger}%`;
    energyBar.style.width = `${pet.energy}%`;
    xpBar.style.width = `${pet.xp}%`;

    if (pet.energy < 25) {
      petEmoji.textContent = '😪';
      moodText.textContent = customMood || 'Getting sleepy... time to rest!';
    } else if (pet.hunger < 30) {
      petEmoji.textContent = '😿';
      moodText.textContent = customMood || 'Feeling hungry! Feed me a snack.';
    } else if (pet.level >= 5) {
      petEmoji.textContent = '🦁';
      moodText.textContent = customMood || 'Majestic & thriving!';
    } else {
      petEmoji.textContent = '🐱';
      moodText.textContent = customMood || 'Happy & ready to browse!';
    }
  }

  document.getElementById('feedBtn').addEventListener('click', () => {
    pet.hunger = clamp(pet.hunger + 22);
    pet.xp += 15;
    bounce();
    saveAndRender('Yum! Thanks for the snack! (+15 XP)');
  });

  document.getElementById('playBtn').addEventListener('click', () => {
    if (pet.energy < 15) {
      saveAndRender('Too tired to play — let me rest first!');
      return;
    }
    pet.energy = clamp(pet.energy - 15);
    pet.hunger = clamp(pet.hunger - 8);
    pet.xp += 25;
    bounce();
    saveAndRender('That was fun! (+25 XP)');
  });

  document.getElementById('restBtn').addEventListener('click', () => {
    pet.energy = clamp(pet.energy + 30);
    pet.xp += 10;
    bounce();
    saveAndRender('Feeling recharged! (+10 XP)');
  });

  document.getElementById('renameBtn').addEventListener('click', () => {
    const newName = nameInput.value.trim().slice(0, 20);
    if (!newName) return;
    pet.name = newName;
    nameInput.value = '';
    saveAndRender(`Hi, I'm ${pet.name}!`);
  });

  saveAndRender();
});
