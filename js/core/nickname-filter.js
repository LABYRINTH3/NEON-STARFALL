/* NEON STARFALL | js/core/nickname-filter.js | Invisible-char cleanup and salted 64-bit hash profanity filter */

const INVISIBLE_CHAR_RE = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;
const COMBINING_MARK_RE = /[\u0300-\u036F\u1AB0-\u1AFF\u1DC0-\u1DFF\u20D0-\u20FF\uFE20-\uFE2F]/g;

let blockedHashSetCache = null;
let blockedConfigRef = null;

function stripUnsafeChars(raw) {
  return String(raw || '')
    .normalize('NFC')
    .replace(INVISIBLE_CHAR_RE, '')
    .replace(COMBINING_MARK_RE, '');
}

function normalizeWordForHash(str) {
  return stripUnsafeChars(str)
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^a-z0-9가-힣ㄱ-ㅎㅏ-ㅣ\u1100-\u11FF]/g, '');
}

// Deterministic 64-bit salted hash (two independent 32-bit FNV-1a lanes -> 16 hex chars)
// Must stay identical to `.github/scripts/build-blocked-words.mjs`.
function hashBlockedToken(token, salt) {
  const input = `${salt}:${token}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x050c5d1f;
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= (code + ((i * 31) & 0xff));
    h2 = Math.imul(h2, 0x01000193);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

function getBlockedLookup() {
  const cfg = typeof BLOCKED_WORD_CONFIG !== 'undefined' ? BLOCKED_WORD_CONFIG : null;
  if (!cfg || !Array.isArray(cfg.hashes) || cfg.hashes.length === 0) {
    return null;
  }
  if (blockedConfigRef !== cfg || !blockedHashSetCache) {
    blockedConfigRef = cfg;
    blockedHashSetCache = {
      salt: String(cfg.salt || 'ns_pf_v1'),
      lengths: Array.isArray(cfg.lengths) ? cfg.lengths.filter((n) => n >= 1 && n <= 24) : [],
      set: new Set(cfg.hashes)
    };
  }
  return blockedHashSetCache;
}

function textMatchesBlockedHash(text, lookup) {
  if (!text) return false;
  for (let li = 0; li < lookup.lengths.length; li++) {
    const len = lookup.lengths[li];
    if (text.length < len) continue;
    for (let start = 0; start <= text.length - len; start++) {
      const sub = text.slice(start, start + len);
      if (lookup.set.has(hashBlockedToken(sub, lookup.salt))) {
        return true;
      }
    }
  }
  return false;
}

function containsBlockedWord(nickname) {
  const lookup = getBlockedLookup();
  if (!lookup) return false;

  const clean = normalizeWordForHash(nickname);
  if (!clean) return false;
  if (textMatchesBlockedHash(clean, lookup)) return true;

  // Catch digit-inserted evasions like "시1발"
  const noDigits = clean.replace(/[0-9]/g, '');
  if (noDigits && noDigits !== clean && textMatchesBlockedHash(noDigits, lookup)) {
    return true;
  }

  // Catch repeated-char evasions like "시시발" or "fuuuuck"
  const collapsed = (noDigits || clean).replace(/(.)\1+/g, '$1');
  if (collapsed && collapsed !== clean && collapsed !== noDigits && textMatchesBlockedHash(collapsed, lookup)) {
    return true;
  }

  return false;
}

function validateNicknameRules(raw) {
  const cleaned = sanitizeNickname(raw);
  if (!cleaned) {
    return { ok: false, reason: 'empty', message: '랭킹 등록을 위해 닉네임을 입력해 주세요' };
  }
  if (containsBlockedWord(cleaned)) {
    return { ok: false, reason: 'blocked', message: '사용할 수 없는 단어가 포함되어 있습니다' };
  }
  return { ok: true, nickname: cleaned };
}
