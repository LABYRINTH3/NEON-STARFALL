/* NEON STARFALL | js/core/storage.js | Local persistence: best scores, nickname, client ID, local rankings & visits */

const STORAGE_KEYS = {
  legacyBest: 'neon_starfall_best_v1',
  bestPrefix: 'neon_starfall_best_v2_',
  nickname: 'neon_starfall_nickname_v1',
  clientId: 'neon_starfall_client_id_v1',
  localRankPrefix: 'neon_starfall_ranks_v1_',
  localVisits: 'neon_starfall_visits_v1',
  visitDateSynced: 'neon_starfall_visit_date_v1',
  mobileTutorialSeen: 'neon_starfall_mobile_tut_v1',
  selectedShip: 'neon_starfall_ship_v1',
  audioSettings: 'neon_starfall_audio_v1'
};

function safeStorageGet(key) {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    return null;
  }
}

function safeStorageSet(key, val) {
  try {
    localStorage.setItem(key, val);
  } catch (e) {
    // Ignore storage errors in sandboxed contexts
  }
}

function loadBest(mode = 'normal') {
  const key = STORAGE_KEYS.bestPrefix + mode;
  let raw = safeStorageGet(key);
  if (raw === null && mode === 'normal') {
    raw = safeStorageGet(STORAGE_KEYS.legacyBest);
  }
  const val = parseInt(raw || '0', 10);
  return Number.isFinite(val) && val > 0 ? val : 0;
}

function saveBest(val, mode = 'normal') {
  const clean = Math.max(0, Math.floor(val));
  safeStorageSet(STORAGE_KEYS.bestPrefix + mode, String(clean));
  if (mode === 'normal') {
    safeStorageSet(STORAGE_KEYS.legacyBest, String(clean));
  }
}

function loadNickname() {
  return (safeStorageGet(STORAGE_KEYS.nickname) || '').trim();
}

function saveNickname(nick) {
  safeStorageSet(STORAGE_KEYS.nickname, nick.trim());
}

function getClientId() {
  let id = safeStorageGet(STORAGE_KEYS.clientId);
  if (id && /^[a-z0-9_]{6,24}$/.test(id)) return id;

  let rand = '';
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < bytes.length; i++) {
      rand += bytes[i].toString(16).padStart(2, '0');
    }
  } else {
    rand = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  }
  id = 'u_' + rand.slice(0, 12);
  safeStorageSet(STORAGE_KEYS.clientId, id);
  return id;
}

function loadLocalRankings(mode) {
  const raw = safeStorageGet(STORAGE_KEYS.localRankPrefix + mode);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    return {};
  }
}

function saveLocalRankings(mode, map) {
  try {
    safeStorageSet(STORAGE_KEYS.localRankPrefix + mode, JSON.stringify(map));
  } catch (e) {
    // Ignore quota errors
  }
}

function loadLocalVisits() {
  const raw = safeStorageGet(STORAGE_KEYS.localVisits);
  if (!raw) return { daily: {}, all: {} };
  try {
    const parsed = JSON.parse(raw);
    return {
      daily: parsed && parsed.daily && typeof parsed.daily === 'object' ? parsed.daily : {},
      all: parsed && parsed.all && typeof parsed.all === 'object' ? parsed.all : {}
    };
  } catch (e) {
    return { daily: {}, all: {} };
  }
}

function saveLocalVisits(data) {
  try {
    safeStorageSet(STORAGE_KEYS.localVisits, JSON.stringify(data));
  } catch (e) {
    // Ignore quota errors
  }
}

function hasSeenMobileTutorial() {
  return safeStorageGet(STORAGE_KEYS.mobileTutorialSeen) === '1';
}

function markMobileTutorialSeen() {
  safeStorageSet(STORAGE_KEYS.mobileTutorialSeen, '1');
}

function loadSelectedShip() {
  return (safeStorageGet(STORAGE_KEYS.selectedShip) || 'starfighter').trim();
}

function saveSelectedShip(shipId) {
  safeStorageSet(STORAGE_KEYS.selectedShip, String(shipId || 'starfighter'));
}

function clampAudioPercent(val, fallback = 100) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function loadAudioSettings() {
  const defaults = {
    master: 100,
    bgm: 100,
    sfx: 100,
    masterMuted: false,
    bgmMuted: false,
    sfxMuted: false
  };
  const raw = safeStorageGet(STORAGE_KEYS.audioSettings);
  if (!raw) return defaults;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaults;
    return {
      master: clampAudioPercent(parsed.master, 100),
      bgm: clampAudioPercent(parsed.bgm, 100),
      sfx: clampAudioPercent(parsed.sfx, 100),
      masterMuted: Boolean(parsed.masterMuted),
      bgmMuted: Boolean(parsed.bgmMuted),
      sfxMuted: Boolean(parsed.sfxMuted)
    };
  } catch (e) {
    return defaults;
  }
}

function saveAudioSettings(settings) {
  if (!settings || typeof settings !== 'object') return;
  try {
    safeStorageSet(STORAGE_KEYS.audioSettings, JSON.stringify({
      master: clampAudioPercent(settings.master, 100),
      bgm: clampAudioPercent(settings.bgm, 100),
      sfx: clampAudioPercent(settings.sfx, 100),
      masterMuted: Boolean(settings.masterMuted),
      bgmMuted: Boolean(settings.bgmMuted),
      sfxMuted: Boolean(settings.sfxMuted)
    }));
  } catch (e) {
    // Ignore storage errors
  }
}
