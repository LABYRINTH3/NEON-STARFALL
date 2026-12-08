/* NEON STARFALL | js/services/backend.js | Firebase SDK (Anonymous Auth + App Check + Realtime Database) with localStorage fallback */

const TOP_RANK_LIMIT = 20;
const FETCH_TIMEOUT_MS = 7500;
const VISITS_CACHE_TTL_MS = 30000;

let visitsCache = null;
let visitsCacheTime = 0;
let firebaseInitialized = false;
let appCheckActivated = false;
let cloudSessionPromise = null;

function hasCloudConfig() {
  if (typeof firebase === 'undefined') return false;
  if (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:') {
    return false;
  }
  const fb = typeof APP_CONFIG !== 'undefined' && APP_CONFIG && APP_CONFIG.firebase;
  if (!fb || !fb.apiKey || !fb.databaseURL) return false;
  return /^https:\/\/[a-z0-9.-]+/i.test(String(fb.databaseURL).trim());
}

function isCloudEnabled() {
  return hasCloudConfig();
}

function getKstDateString() {
  const kstMs = Date.now() + 9 * 60 * 60 * 1000;
  return new Date(kstMs).toISOString().slice(0, 10);
}

function sanitizeNickname(raw) {
  const cleaned = typeof stripUnsafeChars === 'function'
    ? stripUnsafeChars(raw)
    : String(raw || '');
  return cleaned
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

function normalizeNickKey(nickname) {
  return sanitizeNickname(nickname).toLowerCase();
}

function makeEntryKey(nickname, uidOverride = null) {
  const norm = normalizeNickKey(nickname);
  const ownerId = uidOverride || getClientId();
  return `${ownerId}_${hashStringHex(norm)}`;
}

function withTimeout(promise, ms = FETCH_TIMEOUT_MS) {
  let timer = null;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function ensureCloudSession() {
  if (!hasCloudConfig()) {
    return Promise.reject(new Error('cloud-disabled'));
  }
  if (cloudSessionPromise) {
    return cloudSessionPromise;
  }

  cloudSessionPromise = (async () => {
    if (!firebaseInitialized) {
      if (!firebase.apps || firebase.apps.length === 0) {
        firebase.initializeApp(APP_CONFIG.firebase);
      }
      firebaseInitialized = true;
    }

    // Activate App Check BEFORE any Auth or Database calls so tokens attach automatically
    if (!appCheckActivated && APP_CONFIG.recaptchaSiteKey && typeof firebase.appCheck === 'function') {
      firebase.appCheck().activate(APP_CONFIG.recaptchaSiteKey, true);
      appCheckActivated = true;
    }

    const auth = firebase.auth();
    let user = auth.currentUser;

    if (!user) {
      user = await withTimeout(new Promise((resolve) => {
        const unsub = auth.onAuthStateChanged((restoredUser) => {
          unsub();
          resolve(restoredUser);
        });
      }), FETCH_TIMEOUT_MS);
    }

    if (!user) {
      const cred = await withTimeout(auth.signInAnonymously(), FETCH_TIMEOUT_MS);
      user = cred && cred.user ? cred.user : auth.currentUser;
    }

    if (!user || !user.uid) {
      throw new Error('auth-failed');
    }

    return {
      db: firebase.database(),
      uid: user.uid
    };
  })().catch((err) => {
    // Reset cached promise so subsequent actions can retry cleanly
    cloudSessionPromise = null;
    throw err;
  });

  return cloudSessionPromise;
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
    normNick: nickname.toLowerCase(),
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

// Deduplicate entries by normalized nickname, keeping only the highest-ranked record per nickname
function entriesMapToSortedList(map) {
  if (!map || typeof map !== 'object') return [];
  const bestByNick = new Map();
  const keys = Object.keys(map);
  for (let i = 0; i < keys.length; i++) {
    const item = normalizeEntry(keys[i], map[keys[i]]);
    if (!item) continue;
    const prev = bestByNick.get(item.normNick);
    if (!prev || compareRankEntries(item, prev) < 0) {
      bestByNick.set(item.normNick, item);
    }
  }
  const list = Array.from(bestByNick.values());
  list.sort(compareRankEntries);
  return list;
}

function isBetterScore(scoreA, waveA, existing) {
  if (!existing) return true;
  if (scoreA !== existing.score) return scoreA > existing.score;
  return waveA > existing.wave;
}

function findEntryByNickname(sortedList, normNick) {
  if (!normNick) return { rank: null, entry: null };
  for (let i = 0; i < sortedList.length; i++) {
    if (sortedList[i].normNick === normNick) {
      return { rank: i + 1, entry: sortedList[i] };
    }
  }
  return { rank: null, entry: null };
}

function computeRankSummary(sortedList, myKey, myNormNick, runScore, runWave, updatedRecord) {
  const totalPlayers = sortedList.length;
  const top20 = sortedList.slice(0, TOP_RANK_LIMIT);
  const threshold20 = sortedList.length >= TOP_RANK_LIMIT ? sortedList[TOP_RANK_LIMIT - 1].score : 0;

  const { rank: bestRank, entry: bestEntry } = findEntryByNickname(sortedList, myNormNick);

  let runRank;
  if (updatedRecord && bestRank !== null) {
    runRank = bestRank;
  } else {
    let higher = 0;
    for (let i = 0; i < sortedList.length; i++) {
      const e = sortedList[i];
      if (e.normNick === myNormNick) continue;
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
    myKey: bestEntry ? bestEntry.key : myKey,
    myNormNick
  };
}

function submitScoreLocal(mode, nickname, finalScore, finalWave) {
  const cleanNick = sanitizeNickname(nickname) || '익명';
  const normNick = normalizeNickKey(cleanNick);
  const cleanScore = Math.max(0, Math.floor(finalScore));
  const cleanWave = Math.max(1, Math.floor(finalWave));
  const myKey = makeEntryKey(cleanNick);

  const map = loadLocalRankings(mode);
  const beforeSorted = entriesMapToSortedList(map);
  const { entry: existingBest } = findEntryByNickname(beforeSorted, normNick);
  const updatedRecord = isBetterScore(cleanScore, cleanWave, existingBest);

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
    ...computeRankSummary(sorted, myKey, normNick, cleanScore, cleanWave, updatedRecord),
    source: 'local'
  };
}

function fetchRankingsLocal(mode, currentNickname) {
  const map = loadLocalRankings(mode);
  const sorted = entriesMapToSortedList(map);
  const normNick = normalizeNickKey(currentNickname);
  const { rank: myRank, entry: myEntry } = findEntryByNickname(sorted, normNick);

  return {
    mode,
    top20: sorted.slice(0, TOP_RANK_LIMIT),
    totalPlayers: sorted.length,
    myRank,
    myEntry,
    myKey: myEntry ? myEntry.key : (currentNickname ? makeEntryKey(currentNickname) : null),
    myNormNick: normNick || null,
    source: 'local'
  };
}

async function submitScoreAndGetRank({ mode, nickname, score: rawScore, wave: rawWave }) {
  const cleanMode = mode === 'hard' ? 'hard' : 'normal';
  const cleanNick = sanitizeNickname(nickname) || '익명';
  if (typeof containsBlockedWord === 'function' && containsBlockedWord(cleanNick)) {
    throw new Error('blocked-nickname');
  }
  const normNick = normalizeNickKey(cleanNick);
  const cleanScore = Math.max(0, Math.floor(rawScore));
  const cleanWave = Math.max(1, Math.floor(rawWave));

  // Always mirror to local storage as backup
  const localResult = submitScoreLocal(cleanMode, cleanNick, cleanScore, cleanWave);

  if (!hasCloudConfig()) {
    return localResult;
  }

  try {
    const { db, uid } = await ensureCloudSession();
    const myKey = makeEntryKey(cleanNick, uid);
    const modeRef = db.ref(`rankings/${cleanMode}`);

    const beforeSnap = await withTimeout(modeRef.once('value'), FETCH_TIMEOUT_MS);
    const beforeMap = beforeSnap.val() || {};
    const beforeSorted = entriesMapToSortedList(beforeMap);
    const { entry: existingBest } = findEntryByNickname(beforeSorted, normNick);
    const existingMyKey = normalizeEntry(myKey, beforeMap[myKey]);

    const updatedRecord = isBetterScore(cleanScore, cleanWave, existingBest);
    if (updatedRecord && isBetterScore(cleanScore, cleanWave, existingMyKey)) {
      const serverTs = (firebase.database && firebase.database.ServerValue && firebase.database.ServerValue.TIMESTAMP)
        ? firebase.database.ServerValue.TIMESTAMP
        : Date.now();
      await withTimeout(db.ref(`rankings/${cleanMode}/${myKey}`).set({
        nickname: cleanNick,
        score: cleanScore,
        wave: cleanWave,
        updatedAt: serverTs
      }), FETCH_TIMEOUT_MS);

      const afterSnap = await withTimeout(modeRef.once('value'), FETCH_TIMEOUT_MS);
      const afterSorted = entriesMapToSortedList(afterSnap.val());
      return {
        ...computeRankSummary(afterSorted, myKey, normNick, cleanScore, cleanWave, true),
        source: 'cloud'
      };
    }

    return {
      ...computeRankSummary(beforeSorted, myKey, normNick, cleanScore, cleanWave, false),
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
  if (!hasCloudConfig()) {
    return fetchRankingsLocal(cleanMode, currentNickname);
  }

  try {
    const { db, uid } = await ensureCloudSession();
    const allSnap = await withTimeout(db.ref(`rankings/${cleanMode}`).once('value'), FETCH_TIMEOUT_MS);
    const sorted = entriesMapToSortedList(allSnap.val());
    const normNick = normalizeNickKey(currentNickname);
    const { rank: myRank, entry: myEntry } = findEntryByNickname(sorted, normNick);

    return {
      mode: cleanMode,
      top20: sorted.slice(0, TOP_RANK_LIMIT),
      totalPlayers: sorted.length,
      myRank,
      myEntry,
      myKey: myEntry ? myEntry.key : (currentNickname ? makeEntryKey(currentNickname, uid) : null),
      myNormNick: normNick || null,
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
  const localStats = recordLocalVisit(today, getClientId());

  if (!hasCloudConfig()) {
    visitsCache = localStats;
    visitsCacheTime = now;
    return localStats;
  }

  try {
    const { db, uid } = await ensureCloudSession();
    const syncStamp = `${today}:${uid}`;
    const lastSynced = safeStorageGet(STORAGE_KEYS.visitDateSynced);

    if (lastSynced !== syncStamp) {
      await Promise.all([
        withTimeout(db.ref(`visits/daily/${today}/${uid}`).set(true), FETCH_TIMEOUT_MS),
        withTimeout(db.ref(`visits/all/${uid}`).set(true), FETCH_TIMEOUT_MS)
      ]);
      safeStorageSet(STORAGE_KEYS.visitDateSynced, syncStamp);
    }

    const [dailySnap, allSnap] = await Promise.all([
      withTimeout(db.ref(`visits/daily/${today}`).once('value'), FETCH_TIMEOUT_MS),
      withTimeout(db.ref('visits/all').once('value'), FETCH_TIMEOUT_MS)
    ]);

    const todayCount = typeof dailySnap.numChildren === 'function' ? dailySnap.numChildren() : 0;
    const totalCount = typeof allSnap.numChildren === 'function' ? allSnap.numChildren() : 0;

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

function formatAugmentSummary(stacks) {
  if (!stacks || typeof stacks !== 'object') return 'none';
  const entries = Object.keys(stacks)
    .filter((k) => Number(stacks[k]) > 0)
    .sort()
    .map((k) => `${k}:${Math.floor(Number(stacks[k]))}`);
  return (entries.length > 0 ? entries.join(',') : 'none').slice(0, 200);
}

async function recordPlayLog({ mode, nickname, score: rawScore, wave: rawWave, durationSec, device, screen, augments }) {
  if (!hasCloudConfig()) return { ok: false, reason: 'local' };

  const cleanNick = sanitizeNickname(nickname) || '익명';
  if (typeof containsBlockedWord === 'function' && containsBlockedWord(cleanNick)) {
    return { ok: false, reason: 'blocked' };
  }

  try {
    const { db, uid } = await ensureCloudSession();
    const today = getKstDateString();
    const serverTs = (firebase.database && firebase.database.ServerValue && firebase.database.ServerValue.TIMESTAMP)
      ? firebase.database.ServerValue.TIMESTAMP
      : Date.now();

    const payload = {
      uid,
      nickname: cleanNick,
      mode: mode === 'hard' ? 'hard' : 'normal',
      score: Math.max(0, Math.floor(Number(rawScore) || 0)),
      wave: Math.max(1, Math.floor(Number(rawWave) || 1)),
      durationSec: Math.max(0, Math.round(Number(durationSec) || 0)),
      device: device === 'mobile' ? 'mobile' : 'desktop',
      screen: String(screen || '0x0').slice(0, 20),
      augments: String(augments || 'none').slice(0, 200),
      playedAt: serverTs
    };

    const logRef = db.ref(`playLogs/${today}`).push();
    await withTimeout(logRef.set(payload), FETCH_TIMEOUT_MS);
    return { ok: true, id: logRef.key };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : 'network' };
  }
}
