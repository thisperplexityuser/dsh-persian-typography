import { FONT_FACES } from './font-data.js';
import { analyzeText } from './engine.js';

const PLUGIN_NAME = '@local/dsh-persian-typography';
const STYLE_ID = 'dsh-pt-style';
const FONT_CLASS = 'dsh-pt-font';
const DIR_RTL_CLASS = 'dsh-pt-dir-rtl';
const DIR_LTR_CLASS = 'dsh-pt-dir-ltr';
const FONT_FAMILY = 'DSH IranYekan';
const FONT_STACK = '"DSH IranYekan", "IRANYekan", "Segoe UI", Tahoma, "Noto Sans Arabic", system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"';

const EXCLUDED_SELECTOR = [
  'script', 'style', 'noscript', 'template', 'svg', 'canvas', 'math', 'code', 'pre', 'kbd', 'samp',
  '.katex', '[data-code-wrap]', '[data-streamdown="code-block"]', '[data-language]',
  '.cm-editor', '.cm-content', '.md-code-block', '.mermaid', '[data-code-block-preview-pane]',
  '[data-composer-chip]', '[data-composer-command]', '[data-composer-quote]',
  '[aria-hidden="true"]', '[hidden]', '[data-pt-exclude]',
].join(', ');

const EXCLUDED_TAGS = new Set([
  'SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'CANVAS', 'MATH', 'CODE', 'PRE', 'KBD', 'SAMP',
]);

const MD_ROOT_SELECTOR = '[class*="markdown"]';
const MD_BLOCK_SELECTOR = 'p, h1, h2, h3, h4, h5, h6, blockquote, ul, ol, table, td, th, caption, dt, dd';
const USER_BUBBLE_SELECTOR = '[data-message-bubble]';
const USER_STACK_SELECTOR = '[class*="userStack"]';
const COMPOSER_INPUT_SELECTOR = '[data-composer-input]';
const COMPOSER_PLACEHOLDER_SELECTOR = '[data-composer-placeholder]';
const TODO_SELECTOR = '[data-testid="todo-panel"]';
const GOAL_SELECTOR = '[data-goal-bar]';
const MEMORY_ROOT_SELECTOR = '.pm-root';
const SNITCH_PANEL_SELECTOR = '[data-four-role-narrator-panel]';
const SNITCH_TOGGLE_SELECTOR = '[data-four-role-narrator-toggle]';
const SNITCH_PREFIX_EXCLUDE = '[data-four-role-narrator-item] p > strong:first-child';

const MEMORY_TARGET_SELECTOR = [
  'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'dt', 'dd', 'caption', 'blockquote', 'label', 'legend',
  'div[class*="-title"]', 'div[class*="-label"]', 'div[class*="-text"]', 'div[class*="-body"]',
  'div[class*="-summary"]', 'div[class*="-name"]', 'div[class*="-message"]', 'div[class*="-note"]',
  'div[class*="-hint"]', 'div[class*="-description"]', 'div[class*="-lead"]', 'div[class*="-headline"]',
  'div[class*="-sub"]', 'div[class*="-path"]', 'div[class*="-crumb"]',
].join(', ');

function buildCss() {
  const fontFamilyRule = `font-family: ${FONT_STACK} !important;`;
  return `
:root { --dsh-pt-font-stack: ${FONT_STACK}; }
.${FONT_CLASS} { ${fontFamilyRule} }
.${FONT_CLASS} :is(
  p, div, span, a, strong, em, b, i, u, s, small, sub, sup, mark, abbr, cite, q, time,
  label, legend, button, li, dt, dd, h1, h2, h3, h4, h5, h6, blockquote, figcaption,
  table, thead, tbody, tfoot, tr, th, td, caption, input, textarea, select
):not(
  .katex, .katex *, [data-code-wrap], [data-code-wrap] *, [data-streamdown="code-block"],
  [data-streamdown="code-block"] *, [data-language], [data-language] *,
  .cm-editor, .cm-editor *, .cm-content, .cm-content *, .md-code-block, .md-code-block *,
  pre, pre *, code, code *, kbd, kbd *, samp, samp *, math, math *, svg, svg *,
  [data-composer-chip], [data-composer-chip] *, [data-composer-command], [data-composer-command] *,
  [data-composer-quote], [data-composer-quote] *,
  input[type="password"], input[type="url"], input[type="email"], input[type="number"],
  input[type="tel"], input[type="checkbox"], input[type="radio"], input[type="range"],
  input[type="file"], input[type="color"], [aria-hidden="true"], [aria-hidden="true"] *
) { ${fontFamilyRule} }
.${FONT_CLASS} :is(pre, code, kbd, samp) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace !important;
}
.${DIR_RTL_CLASS} {
  direction: rtl !important;
  text-align: start !important;
  unicode-bidi: isolate !important;
}
.${DIR_LTR_CLASS} {
  direction: ltr !important;
  text-align: start !important;
  unicode-bidi: isolate !important;
}
/* The host To-dos list is overflow-y:auto with overflow-x left visible (computed
   to auto). RTL items move the animated in-progress spinner to the right edge,
   where the rotating spinner box protrudes a few pixels past the list and
   toggles a horizontal scrollbar. That scrollbar changes the list height and
   feeds back into the vertical scrollbar, making the expanded panel oscillate.
   List rows already ellipsize their content, so horizontal scrolling is never
   needed here. */
[data-testid="todo-panel"] ul {
  overflow-x: hidden !important;
}
`;
}

function isElement(node) {
  return Boolean(node && node.nodeType === 1);
}

function isTextInput(element) {
  if (!isElement(element)) return false;
  const tag = String(element.tagName || '').toUpperCase();
  if (tag === 'TEXTAREA') return true;
  if (tag !== 'INPUT') return false;
  const type = String(element.getAttribute('type') || 'text').toLowerCase();
  return type === '' || type === 'text' || type === 'search';
}

function matchesSelector(element, selector) {
  try {
    return Boolean(element && typeof element.matches === 'function' && element.matches(selector));
  } catch {
    return false;
  }
}

function closestSafe(element, selector) {
  try {
    return element && typeof element.closest === 'function' ? element.closest(selector) : null;
  } catch {
    return null;
  }
}

function hasDirectText(element) {
  if (!element) return false;
  for (let child = element.firstChild; child; child = child.nextSibling) {
    if (child.nodeType === 3 && child.nodeValue && child.nodeValue.trim()) return true;
  }
  return false;
}

function readableText(root, options) {
  if (!isElement(root)) return '';
  const tag = String(root.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA') return root.value || '';

  const opts = options || {};
  const skipNestedLists = opts.skipNestedLists === true;
  const extraExclude = opts.extraExclude || '';
  const chunks = [];

  function walk(node, isRoot) {
    if (!node) return;
    if (node.nodeType === 3) {
      if (node.nodeValue) chunks.push(node.nodeValue);
      return;
    }
    if (node.nodeType !== 1) return;
    if (!isRoot) {
      const nodeTag = String(node.tagName || '').toUpperCase();
      if (EXCLUDED_TAGS.has(nodeTag)) return;
      if (matchesSelector(node, EXCLUDED_SELECTOR)) return;
      if (extraExclude && matchesSelector(node, extraExclude)) return;
      if (skipNestedLists && (nodeTag === 'UL' || nodeTag === 'OL')) return;
    }
    for (let child = node.firstChild; child; child = child.nextSibling) walk(child, false);
  }

  walk(root, true);
  return chunks.join(' ');
}

function loadFontData() {
  const faces = [];
  for (const face of FONT_FACES) {
    try {
      const binary = atob(face.base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      faces.push({ weight: face.weight, bytes });
    } catch (error) {
      try { console.warn('[dsh-pt] failed to decode font weight ' + face.weight, error); } catch {}
    }
  }
  return faces;
}

export function createRuntime(documentRef, windowRef) {
  const doc = documentRef;
  const win = windowRef || (doc && doc.defaultView) || globalThis;
  const dirStates = new Map();
  const fontElements = new Set();
  const loadedFonts = [];
  let styleElement = null;
  let observer = null;
  let rafId = 0;
  let started = false;
  let scanCount = 0;

  function addFont(element) {
    if (!isElement(element) || !element.classList) return;
    if (!element.classList.contains(FONT_CLASS)) element.classList.add(FONT_CLASS);
    fontElements.add(element);
  }

  function restoreDirection(element) {
    const original = dirStates.get(element);
    if (!original) return;
    try {
      if (element.classList) {
        if (element.classList.contains(DIR_RTL_CLASS)) element.classList.remove(DIR_RTL_CLASS);
        if (element.classList.contains(DIR_LTR_CLASS)) element.classList.remove(DIR_LTR_CLASS);
      }
      if (original.hadDir) {
        const restored = original.dir == null ? '' : original.dir;
        if (typeof element.getAttribute !== 'function' || element.getAttribute('dir') !== restored) {
          element.setAttribute('dir', restored);
        }
      } else if (typeof element.getAttribute === 'function' && element.getAttribute('dir') !== null) {
        if (typeof element.removeAttribute === 'function') element.removeAttribute('dir');
      }
    } catch {}
    dirStates.delete(element);
  }

  function applyDirection(element, direction) {
    if (!isElement(element) || !element.classList) return;
    if (direction !== 'rtl' && direction !== 'ltr') {
      restoreDirection(element);
      return;
    }
    let original = dirStates.get(element);
    if (!original) {
      original = {
        hadDir: typeof element.hasAttribute === 'function' ? element.hasAttribute('dir') : false,
        dir: typeof element.getAttribute === 'function' ? element.getAttribute('dir') : null,
      };
      dirStates.set(element, original);
    }
    // Idempotent DOM writes: schedules re-scan while assistant text streams.
    // Rewriting an unchanged dir attribute still emits an attribute mutation and
    // invalidates style on every frame, which made the To-dos panel jitter.
    const currentDir = typeof element.getAttribute === 'function' ? element.getAttribute('dir') : null;
    if (currentDir !== direction && typeof element.setAttribute === 'function') {
      element.setAttribute('dir', direction);
    }
    if (direction === 'rtl') {
      if (!element.classList.contains(DIR_RTL_CLASS)) element.classList.add(DIR_RTL_CLASS);
      if (element.classList.contains(DIR_LTR_CLASS)) element.classList.remove(DIR_LTR_CLASS);
    } else {
      if (!element.classList.contains(DIR_LTR_CLASS)) element.classList.add(DIR_LTR_CLASS);
      if (element.classList.contains(DIR_RTL_CLASS)) element.classList.remove(DIR_RTL_CLASS);
    }
  }

  function applyTextDirection(element, text, options) {
    const result = analyzeText(text);
    applyDirection(element, result.direction);
    return result;
  }

  function scanMarkdownRoot(root) {
    if (!root || !root.querySelectorAll) return;
    let nodes;
    try { nodes = root.querySelectorAll(MD_BLOCK_SELECTOR); } catch { return; }
    for (const element of nodes) {
      if (closestSafe(element, EXCLUDED_SELECTOR)) continue;
      const owner = closestSafe(element, MD_ROOT_SELECTOR);
      if (owner !== root) continue;
      const tag = String(element.tagName || '').toUpperCase();
      const text = readableText(element, { skipNestedLists: tag === 'UL' || tag === 'OL' });
      applyTextDirection(element, text);
    }
  }

  function scanMarkdown() {
    const roots = [];
    for (const element of doc.querySelectorAll(MD_ROOT_SELECTOR)) {
      if (closestSafe(element, EXCLUDED_SELECTOR)) continue;
      addFont(element);
      roots.push(element);
    }
    for (const root of roots) {
      const parent = root.parentElement;
      const nestedOwner = parent ? closestSafe(parent, MD_ROOT_SELECTOR) : null;
      if (nestedOwner) continue;
      scanMarkdownRoot(root);
    }
  }

  function scanUserMessages() {
    for (const element of doc.querySelectorAll(USER_STACK_SELECTOR)) addFont(element);
    for (const bubble of doc.querySelectorAll(USER_BUBBLE_SELECTOR)) {
      if (closestSafe(bubble, EXCLUDED_SELECTOR)) continue;
      addFont(bubble);
      applyTextDirection(bubble, readableText(bubble));
    }
  }

  function scanComposer() {
    for (const input of doc.querySelectorAll(COMPOSER_INPUT_SELECTOR)) {
      addFont(input);
      applyTextDirection(input, readableText(input));
    }
    for (const placeholder of doc.querySelectorAll(COMPOSER_PLACEHOLDER_SELECTOR)) {
      addFont(placeholder);
      applyTextDirection(placeholder, readableText(placeholder));
    }
  }

  function scanTodo() {
    for (const root of doc.querySelectorAll(TODO_SELECTOR)) {
      addFont(root);
      const header = root.querySelector('button');
      if (header && !closestSafe(header, EXCLUDED_SELECTOR)) {
        applyTextDirection(header, readableText(header));
      }
      for (const item of root.querySelectorAll('li')) {
        if (closestSafe(item, EXCLUDED_SELECTOR)) continue;
        applyTextDirection(item, readableText(item));
      }
    }
  }

  function scanGoal() {
    for (const root of doc.querySelectorAll(GOAL_SELECTOR)) {
      addFont(root);
      for (const span of root.querySelectorAll('div > span')) {
        if (closestSafe(span, 'button') || closestSafe(span, EXCLUDED_SELECTOR)) continue;
        const text = readableText(span);
        if (!text.trim()) continue;
        applyTextDirection(span, text);
      }
      for (const field of root.querySelectorAll('textarea, input')) {
        if (!isTextInput(field)) continue;
        addFont(field);
        applyTextDirection(field, field.value || '');
      }
    }
  }

  function scanMemory() {
    for (const root of doc.querySelectorAll(MEMORY_ROOT_SELECTOR)) {
      addFont(root);
      for (const element of root.querySelectorAll(MEMORY_TARGET_SELECTOR)) {
        if (closestSafe(element, EXCLUDED_SELECTOR)) continue;
        if (closestSafe(element, MEMORY_ROOT_SELECTOR) !== root) continue;
        if (closestSafe(element, 'button')) continue;

        const parent = element.parentElement;
        const ancestor = parent ? closestSafe(parent, MEMORY_TARGET_SELECTOR) : null;
        if (ancestor && ancestor !== root && closestSafe(ancestor, EXCLUDED_SELECTOR) === null) continue;

        const text = readableText(element);
        if (!text.trim()) continue;
        applyTextDirection(element, text);
      }
      for (const field of root.querySelectorAll('textarea, input')) {
        if (!isTextInput(field)) continue;
        addFont(field);
        applyTextDirection(field, field.value || '');
      }
    }
  }

  function scanSnitch() {
    for (const toggle of doc.querySelectorAll(SNITCH_TOGGLE_SELECTOR)) {
      addFont(toggle);
      applyTextDirection(toggle, readableText(toggle));
    }
    for (const panel of doc.querySelectorAll(SNITCH_PANEL_SELECTOR)) {
      addFont(panel);
      for (const paragraph of panel.querySelectorAll('p')) {
        if (closestSafe(paragraph, EXCLUDED_SELECTOR)) continue;
        const inItem = Boolean(closestSafe(paragraph, '[data-four-role-narrator-item]'));
        applyTextDirection(paragraph, readableText(paragraph, {
          extraExclude: inItem ? SNITCH_PREFIX_EXCLUDE : '',
        }));
      }
      for (const element of panel.querySelectorAll('div, [data-four-role-narrator-meta]')) {
        if (!isElement(element) || closestSafe(element, EXCLUDED_SELECTOR)) continue;
        if (closestSafe(element, 'p')) continue;
        const explicit = matchesSelector(element, '[data-four-role-narrator-meta]') ||
          matchesSelector(element, '[data-four-role-narrator-status]');
        if (!explicit && !hasDirectText(element)) continue;
        if (!explicit && closestSafe(element, 'button')) continue;
        const text = readableText(element);
        if (!text.trim()) continue;
        applyTextDirection(element, text);
      }
    }
  }

  function scanDocument() {
    if (!doc || !doc.body) return;
    scanCount += 1;
    for (const element of Array.from(dirStates.keys())) {
      if (!element.isConnected) dirStates.delete(element);
    }
    scanMarkdown();
    scanUserMessages();
    scanComposer();
    scanTodo();
    scanGoal();
    scanMemory();
    scanSnitch();
  }

  function scheduleScan() {
    if (!started) return;
    if (rafId) return;
    rafId = (win.requestAnimationFrame || ((fn) => win.setTimeout(fn, 16)))(() => {
      rafId = 0;
      scanDocument();
    });
  }

  function onInput(event) {
    const target = event && event.target;
    if (!isElement(target)) return;
    const composer = closestSafe(target, COMPOSER_INPUT_SELECTOR);
    if (composer) {
      applyTextDirection(composer, readableText(composer));
      return;
    }
    if (!isTextInput(target)) return;
    if (!closestSafe(target, MEMORY_ROOT_SELECTOR) && !closestSafe(target, GOAL_SELECTOR)) return;
    applyTextDirection(target, target.value || '');
  }

  function loadFonts() {
    if (typeof win.FontFace !== 'function' || !doc.fonts || typeof doc.fonts.add !== 'function') return;
    for (const face of loadFontData()) {
      try {
        const fontFace = new win.FontFace(FONT_FAMILY, face.bytes.buffer, {
          weight: String(face.weight),
          style: 'normal',
          display: 'swap',
        });
        doc.fonts.add(fontFace);
        loadedFonts.push(fontFace);
        if (typeof fontFace.load === 'function') {
          fontFace.load().catch((error) => {
            try { console.warn('[dsh-pt] font failed to load (weight ' + face.weight + ')', error); } catch {}
          });
        }
      } catch (error) {
        try { console.warn('[dsh-pt] FontFace construction failed (weight ' + face.weight + ')', error); } catch {}
      }
    }
  }

  function start() {
    if (started) return stop;
    if (!doc || !doc.head || !doc.body) return stop;
    started = true;

    const existingStyle = doc.getElementById(STYLE_ID);
    if (existingStyle && existingStyle.parentNode) existingStyle.parentNode.removeChild(existingStyle);
    styleElement = doc.createElement('style');
    styleElement.id = STYLE_ID;
    styleElement.setAttribute('data-dsh-persian-typography', '');
    styleElement.textContent = buildCss();
    doc.head.appendChild(styleElement);

    loadFonts();

    if (typeof win.MutationObserver === 'function') {
      observer = new win.MutationObserver(() => scheduleScan());
      observer.observe(doc.body, { childList: true, characterData: true, subtree: true });
    }
    doc.addEventListener('input', onInput, true);

    try {
      win.__dshPersianTypography = {
        version: '1.0.0',
        analyze: analyzeText,
        scan: scanDocument,
        getState: () => ({
          started,
          scanCount,
          loadedFonts: loadedFonts.length,
          managedDirections: dirStates.size,
          fontElements: fontElements.size,
        }),
      };
    } catch {}

    scanDocument();
    return stop;
  }

  function stop() {
    if (!started) return;
    started = false;
    if (observer) {
      try { observer.disconnect(); } catch {}
      observer = null;
    }
    if (rafId) {
      try {
        (win.cancelAnimationFrame || win.clearTimeout)(rafId);
      } catch {}
      rafId = 0;
    }
    try { doc.removeEventListener('input', onInput, true); } catch {}

    for (const element of Array.from(dirStates.keys())) {
      const original = dirStates.get(element);
      try {
        if (element.classList) {
          if (element.classList.contains(DIR_RTL_CLASS)) element.classList.remove(DIR_RTL_CLASS);
          if (element.classList.contains(DIR_LTR_CLASS)) element.classList.remove(DIR_LTR_CLASS);
        }
        if (original.hadDir) {
          const restored = original.dir == null ? '' : original.dir;
          if (typeof element.getAttribute !== 'function' || element.getAttribute('dir') !== restored) {
            element.setAttribute('dir', restored);
          }
        } else if (typeof element.getAttribute === 'function' && element.getAttribute('dir') !== null) {
          if (typeof element.removeAttribute === 'function') element.removeAttribute('dir');
        }
      } catch {}
    }
    dirStates.clear();

    for (const element of Array.from(fontElements)) {
      try { element.classList.remove(FONT_CLASS); } catch {}
    }
    fontElements.clear();
    if (typeof doc.querySelectorAll === 'function') {
      for (const element of doc.querySelectorAll('.' + FONT_CLASS)) {
        try { element.classList.remove(FONT_CLASS); } catch {}
      }
    }

    if (styleElement && styleElement.parentNode) styleElement.parentNode.removeChild(styleElement);
    styleElement = null;

    if (doc.fonts && typeof doc.fonts.delete === 'function') {
      for (const fontFace of loadedFonts) {
        try { doc.fonts.delete(fontFace); } catch {}
      }
    }
    loadedFonts.length = 0;

    try {
      if (win.__dshPersianTypography && win.__dshPersianTypography.version === '1.0.0') {
        delete win.__dshPersianTypography;
      }
    } catch {}
  }

  return {
    start,
    stop,
    scan: scanDocument,
    analyze: analyzeText,
    readableText,
    getState: () => ({
      started,
      scanCount,
      loadedFonts: loadedFonts.length,
      managedDirections: dirStates.size,
      fontElements: fontElements.size,
    }),
  };
}

export function apply(ctx) {
  if (typeof document === 'undefined') return;
  const runtime = createRuntime(document, typeof window !== 'undefined' ? window : document.defaultView);
  if (ctx && typeof ctx.effect === 'function') {
    ctx.effect(() => runtime.start(), 'dsh-persian-typography: runtime');
  } else {
    runtime.start();
  }
}
