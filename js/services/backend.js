/* NEON STARFALL | js/services/backend.js | Firebase Realtime Database REST API + localStorage fallback for rankings & visitor stats */

const TOP_RANK_LIMIT = 20;
const FETCH_TIMEOUT_MS = 6500;
const VISITS_CACHE_TTL_MS = 30000;

let visitsCache = null;
let visitsCacheTime = 0;

function getFirebaseBaseUrl() {
  const raw = (typeof APP_CONFIG !== 'undefined' && APP_CONFIG && APP_CONFIG.firebaseDatabaseUrl)
    ? String(APP_CONFIG.firebaseDatabaseUrl).trim()
    : '';
  if (!raw) return '';
  if (!/^https:\/\/[a-z0-9.-]+/i.test(raw)) return '';
  if (raw.includes('YOUR_') || raw.includes('example')) return '';
  return raw.replace(/\/+$/, '');
}

function isCloudEnabled() {
  return getFirebaseBaseUrl().length > 0;
}

function getKstDateString() {
  const kstMs = Date.now() + 9 * 60 * 60 * 1000;
  return new Date(kstMs).toISOString().slice(0, 10);
}

function sanitizeNickname(raw) {
  return String(raw || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, 12);
}

function hashStringHex(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function makeEntryKey(nickname) {
  const norm = sanitizeNickname(nickname).toLowerCase();
  return `${getClientId()}_${hashStringHex(norm)}`;
}

async function fetchJsonWithTimeout(url, options = {}) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS) : null;
  try {
    const res = await fetch(url, {
      ...options,
      signal: controller ? controller.signal : undefined
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function normalizeEntry(key, raw) {
  if (!raw || typeof raw !== 'object') return null;
  const nickname = sanitizeNickname(raw.nickname);
  const scoreVal = Math.max(0, Math.floor(Number(raw.score) || 0));
  const waveVal = Math.max(1, Math.floor(Number(raw.wave) || 1));
  const updatedAt = Number(raw.updatedAt) || 0;
  if (!nickname) return null;
  return {
    key,
    nickname,
    score: scoreVal,
    wave: waveVal,
    updatedAt
  };
}

function compareRankEntries(a, b) {
  if (b.score !== a.score) return b.score - a.score;
  if (b.wave !== a.wave) return b.wave - a.wave;
  if (a.updatedAt !== b.updatedAt) return a.updatedAt - b.updatedAt;
  return a.key.localeCompare(b.key);
}

function entriesMapToSortedList(map) {
  if (!map || typeof map !== 'object') return [];
  const list = [];
  const keys = Object.keys(map);
  for (let i = 0; i < keys.length; i++) {
    const item = normalizeEntry(keys[i], map[keys[i]]);
    if (item) list.push(item);
  }
  list.sort(compareRankEntries);
  return list;
}

function computeRankSummary(sortedList, myKey, runScore, runWave, updatedRecord) {
  const totalPlayers = sortedList.length;
  const top20 = sortedList.slice(0, TOP_RANK_LIMIT);
  const threshold20 = sortedList.length >= TOP_RANK_LIMIT ? sortedList[TOP_RANK_LIMIT - 1].score : 0;

  let bestRank = null;
  let bestEntry = null;
  for (let i = 0; i < sortedList.length; i++) {
    if (sortedList[i].key === myKey) {
      bestRank = i + 1;
      bestEntry = sortedList[i];
      break;
    }
  }

  let runRank;
  if (updatedRecord && bestRank !== null) {
    runRank = bestRank;
  } else {
    // Calculate where this run's score would rank among other players
    let higher = 0;
    for (let i = 0; i < sortedList.length; i++) {
      const e = sortedList[i];
      if (e.key === myKey) continue;
      if (e.score > runScore || (e.score === runScore && e.wave >= runWave)) {
        higher++;
      }
    }
    runRank = higher + 1;
  }

  return {
    top20,
    totalPlayers,
    bestRank,
    bestScore: bestEntry ? bestEntry.score : runScore,
    runRank,
    updatedRecord,
    threshold20,
    myKey
  };
}

function submitScoreLocal(mode, nickname, finalScore, finalWave) {
  const cleanNick = sanitizeNickname(nickname) || '익명';
  const cleanScore = Math.max(0, Math.floor(finalScore));
  const cleanWave = Math.max(1, Math.floor(finalWave));
  const myKey = makeEntryKey(cleanNick);

  const map = loadLocalRankings(mode);
  const existing = normalizeEntry(myKey, map[myKey]);
  const updatedRecord = !existing || cleanScore > existing.score || (cleanScore === existing.score && cleanWave > existing.wave);

  if (updatedRecord) {
    map[myKey] = {
      nickname: cleanNick,
      score: cleanScore,
      wave: cleanWave,
      updatedAt: Date.now()
    };
    saveLocalRankings(mode, map);
  }

  const sorted = entriesMapToSortedList(map);
  return {
    ...computeRankSummary(sorted, myKey, cleanScore, cleanWave, updatedRecord),
    source: 'local'
  };
}

function fetchRankingsLocal(mode, currentNickname) {
  const map = loadLocalRankings(mode);
  const sorted = entriesMapToSortedList(map);
  const myKey = currentNickname ? makeEntryKey(currentNickname) : null;

  let myRank = null;
  let myEntry = null;
  if (myKey) {
    for (let i = 0; i < sorted.length; i++) {
      if (sorted[i].key === myKey) {
        myRank = i + 1;
        myEntry = sorted[i];
        break;
      }
    }
  }

  return {
    mode,
    top20: sorted.slice(0, TOP_RANK_LIMIT),
    totalPlayers: sorted.length,
    myRank,
    myEntry,
    myKey,
    source: 'local'
  };
}

async function submitScoreAndGetRank({ mode, nickname, score: rawScore, wave: rawWave }) {
  const cleanMode = mode === 'hard' ? 'hard' : 'normal';
  const cleanNick = sanitizeNickname(nickname) || '익명';
  const cleanScore = Math.max(0, Math.floor(rawScore));
  const cleanWave = Math.max(1, Math.floor(rawWave));
  const myKey = makeEntryKey(cleanNick);

  // Always mirror to local storage as backup
  const localResult = submitScoreLocal(cleanMode, cleanNick, cleanScore, cleanWave);

  const baseUrl = getFirebaseBaseUrl();
  if (!baseUrl) {
    return localResult;
  }

  try {
    const entryUrl = `${baseUrl}/rankings/${cleanMode}/${encodeURIComponent(myKey)}.json`;
    const existingRaw = await fetchJsonWithTimeout(entryUrl);
    const existing = normalizeEntry(myKey, existingRaw);

    const updatedRecord = !existing || cleanScore > existing.score || (cleanScore === existing.score && cleanWave > existing.wave);
    if (updatedRecord) {
      const payload = {
        nickname: cleanNick,
        score: cleanScore,
        wave: cleanWave,
        updatedAt: Date.now()
      };
      await fetchJsonWithTimeout(entryUrl, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    }

    const allMap = await fetchJsonWithTimeout(`${baseUrl}/rankings/${cleanMode}.json`);
    const sorted = entriesMapToSortedList(allMap);
    return {
      ...computeRankSummary(sorted, myKey, cleanScore, cleanWave, updatedRecord),
      source: 'cloud'
    };
  } catch (err) {
    return {
      ...localResult,
      source: 'local-fallback',
      error: err && err.message ? err.message : 'network'
    };
  }
}

async function fetchTopRankings(mode, currentNickname = '') {
  const cleanMode = mode === 'hard' ? 'hard' : 'normal';
  const baseUrl = getFirebaseBaseUrl();
  if (!baseUrl) {
    return fetchRankingsLocal(cleanMode, currentNickname);
  }

  try {
    const allMap = await fetchJsonWithTimeout(`${baseUrl}/rankings/${cleanMode}.json`);
    const sorted = entriesMapToSortedList(allMap);
    const myKey = currentNickname ? makeEntryKey(currentNickname) : null;

    let myRank = null;
    let myEntry = null;
    if (myKey) {
      for (let i = 0; i < sorted.length; i++) {
        if (sorted[i].key === myKey) {
          myRank = i + 1;
          myEntry = sorted[i];
          break;
        }
      }
    }

    return {
      mode: cleanMode,
      top20: sorted.slice(0, TOP_RANK_LIMIT),
      totalPlayers: sorted.length,
      myRank,
      myEntry,
      myKey,
      source: 'cloud'
    };
  } catch (err) {
    const local = fetchRankingsLocal(cleanMode, currentNickname);
    return {
      ...local,
      source: 'local-fallback',
      error: err && err.message ? err.message : 'network'
    };
  }
}

function recordLocalVisit(today, visitorId) {
  const data = loadLocalVisits();
  if (!data.daily[today] || typeof data.daily[today] !== 'object') {
    data.daily[today] = {};
  }
  data.daily[today][visitorId] = true;
  data.all[visitorId] = true;

  // Prune old local daily buckets beyond last 14 days
  const dates = Object.keys(data.daily).sort();
  if (dates.length > 14) {
    for (let i = 0; i < dates.length - 14; i++) {
      delete data.daily[dates[i]];
    }
  }
  saveLocalVisits(data);

  return {
    today: Object.keys(data.daily[today]).length,
    total: Object.keys(data.all).length,
    source: 'local'
  };
}

async function recordAndFetchVisits(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && visitsCache && (now - visitsCacheTime) < VISITS_CACHE_TTL_MS) {
    return visitsCache;
  }

  const today = getKstDateString();
  const visitorId = getClientId();
  const localStats = recordLocalVisit(today, visitorId);

  const baseUrl = getFirebaseBaseUrl();
  if (!baseUrl) {
    visitsCache = localStats;
    visitsCacheTime = now;
    return localStats;
  }

  try {
    const lastSyncedDate = safeStorageGet(STORAGE_KEYS.visitDateSynced);
    if (lastSyncedDate !== today) {
      const vid = encodeURIComponent(visitorId);
      await Promise.all([
        fetchJsonWithTimeout(`${baseUrl}/visits/daily/${today}/${vid}.json`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: 'true'
        }),
        fetchJsonWithTimeout(`${baseUrl}/visits/all/${vid}.json`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: 'true'
        })
      ]);
      safeStorageSet(STORAGE_KEYS.visitDateSynced, today);
    }

    const [dailyMap, allMap] = await Promise.all([
      fetchJsonWithTimeout(`${baseUrl}/visits/daily/${today}.json?shallow=true`),
      fetchJsonWithTimeout(`${baseUrl}/visits/all.json?shallow=true`)
    ]);

    const todayCount = dailyMap && typeof dailyMap === 'object' ? Object.keys(dailyMap).length : 0;
    const totalCount = allMap && typeof allMap === 'object' ? Object.keys(allMap).length : 0;

    const result = {
      today: Math.max(1, todayCount),
      total: Math.max(1, totalCount, todayCount),
      source: 'cloud'
    };
    visitsCache = result;
    visitsCacheTime = now;
    return result;
  } catch (err) {
    const fallback = {
      ...localStats,
      source: 'local-fallback',
      error: err && err.message ? err.message : 'network'
    };
    visitsCache = fallback;
    visitsCacheTime = now;
    return fallback;
  }
}
