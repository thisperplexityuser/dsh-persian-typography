const ARABIC_CHAR_RE = /\p{Script=Arabic}/u;
const LATIN_CHAR_RE = /\p{Script=Latin}/u;
const LETTER_RE = /\p{Letter}/gu;
const EDGE_JUNK_RE = /^[\p{P}\p{S}\p{Z}]+|[\p{P}\p{S}\p{Z}]+$/gu;

const TECH_ABBREVIATIONS = new Set([
  'js', 'ts', 'jsx', 'tsx', 'css', 'html', 'sql', 'xml', 'json', 'yaml', 'yml',
  'npm', 'git', 'api', 'ui', 'ux', 'db', 'orm', 'cli', 'ide', 'cpu', 'gpu',
  'ram', 'http', 'https', 'url', 'cdn', 'jwt', 'dom', 'node', 'vue', 'php',
  'ios', 'sdk', 'ssh', 'tcp', 'udp', 'ip', 'dns', 'ssl', 'tls', 'aws', 'gcp',
]);

const URL_RE = /^(?:https?:\/\/|www\.)\S+/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PATH_LIKE_RE = /^[\w./\\:@%+=~-]+$/;
const EXTENSION_RE = /^\.[A-Za-z0-9]{1,6}$/;
const SEMVER_RE = /^v?\d+(?:\.\d+){1,3}(?:-[\w.]+)?$/i;
const ACRONYM_RE = /^[A-Z]{2,5}$/;

function isTechnicalToken(token) {
  if (!token) return false;
  if (URL_RE.test(token) || EMAIL_RE.test(token)) return true;
  if (SEMVER_RE.test(token)) return true;
  if (ACRONYM_RE.test(token)) return true;
  if (TECH_ABBREVIATIONS.has(token.toLowerCase())) return true;
  if ((token.includes('/') || token.includes('\\')) && PATH_LIKE_RE.test(token)) return true;
  const dot = token.lastIndexOf('.');
  if (dot > 0 && EXTENSION_RE.test(token.slice(dot)) && /^[\w.-]+$/.test(token)) return true;
  return false;
}

function firstStrongInToken(token) {
  for (const ch of token) {
    if (ARABIC_CHAR_RE.test(ch)) return 'rtl';
    if (LATIN_CHAR_RE.test(ch)) return 'ltr';
  }
  return null;
}

function countScriptLetters(token) {
  let rtlLetters = 0;
  let ltrLetters = 0;
  const letters = token.match(LETTER_RE);
  if (!letters) return { rtlLetters, ltrLetters };
  for (const letter of letters) {
    if (ARABIC_CHAR_RE.test(letter)) rtlLetters += 1;
    else if (LATIN_CHAR_RE.test(letter)) ltrLetters += 1;
  }
  return { rtlLetters, ltrLetters };
}

export function analyzeText(input) {
  const source = typeof input === 'string' ? input : '';
  if (!source.trim()) return { direction: null, rtl: 0, ltr: 0, tokens: [], tieBreak: null };

  let rtl = 0;
  let ltr = 0;
  let tieBreak = null;
  const tokens = [];

  for (const rawToken of source.split(/\s+/u)) {
    const token = rawToken.replace(EDGE_JUNK_RE, '');
    if (!token) continue;

    const { rtlLetters, ltrLetters } = countScriptLetters(token);
    if (rtlLetters === 0 && ltrLetters === 0) continue;
    if (isTechnicalToken(token)) continue;

    if (tieBreak === null) {
      const strong = firstStrongInToken(token);
      if (strong) tieBreak = strong;
    }
    tokens.push(token);

    if (rtlLetters > 0 && ltrLetters === 0) {
      rtl += 1;
    } else if (ltrLetters > 0 && rtlLetters === 0) {
      ltr += 1;
    } else {
      const total = rtlLetters + ltrLetters;
      rtl += rtlLetters / total;
      ltr += ltrLetters / total;
    }
  }

  if (tokens.length === 0) {
    return { direction: null, rtl: 0, ltr: 0, tokens: [], tieBreak: null };
  }

  const epsilon = 1e-9;
  let direction;
  if (rtl > ltr + epsilon) direction = 'rtl';
  else if (ltr > rtl + epsilon) direction = 'ltr';
  else direction = tieBreak;

  return { direction, rtl, ltr, tokens, tieBreak };
}

export function detectDirection(input) {
  return analyzeText(input).direction;
}
