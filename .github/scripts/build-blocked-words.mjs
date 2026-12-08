import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const INVISIBLE_CHAR_RE = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;
const COMBINING_MARK_RE = /[\u0300-\u036F\u1AB0-\u1AFF\u1DC0-\u1DFF\u20D0-\u20FF\uFE20-\uFE2F]/g;

function normalizeWordForHash(str) {
  return String(str || '')
    .normalize('NFC')
    .replace(INVISIBLE_CHAR_RE, '')
    .replace(COMBINING_MARK_RE, '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^a-z0-9가-힣ㄱ-ㅎㅏ-ㅣ\u1100-\u11FF]/g, '');
}

// Must stay identical to `hashBlockedToken` in `js/core/nickname-filter.js`.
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

function parseBlockedWords(raw) {
  if (!raw) return [];
  const words = new Set();
  const lines = String(raw).split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const parts = trimmed.split(/[,;]+/);
    for (const part of parts) {
      const norm = normalizeWordForHash(part);
      if (norm.length >= 1 && norm.length <= 24) {
        words.add(norm);
      }
    }
  }
  return Array.from(words);
}

const outPath = process.argv[2] || '_site/js/core/blocked-words.js';
const rawSecret = process.env.BLOCKED_WORDS || '';
const words = parseBlockedWords(rawSecret);
const salt = 'ns_' + crypto.randomBytes(6).toString('hex');

const lengthsSet = new Set();
const hashesSet = new Set();
for (const word of words) {
  lengthsSet.add(word.length);
  hashesSet.add(hashBlockedToken(word, salt));
}

const lengths = Array.from(lengthsSet).sort((a, b) => a - b);
const hashes = Array.from(hashesSet).sort();

const output = [
  '/* NEON STARFALL | js/core/blocked-words.js | Generated hashed blocked-word table */',
  'const BLOCKED_WORD_CONFIG = {',
  `  salt: ${JSON.stringify(salt)},`,
  `  lengths: ${JSON.stringify(lengths)},`,
  `  hashes: ${JSON.stringify(hashes)}`,
  '};',
  ''
].join('\n');

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, output, 'utf8');
console.log(`Generated blocked-word table (${hashes.length} entries) -> ${outPath}`);
