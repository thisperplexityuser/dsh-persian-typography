import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createRuntime } from '../src/runtime.js';

const require = createRequire('D:/DSH/home/profiles/desktop/package.json');
const { parseHTML } = require('linkedom');

class FakeFontFace {
  constructor(family, source, descriptors) {
    this.family = family;
    this.source = source;
    this.descriptors = descriptors;
  }
  load() {
    return Promise.resolve(this);
  }
}

function makeDom(html) {
  const { window, document } = parseHTML(`<!doctype html><html><head></head><body>${html}</body></html>`);
  const addedFonts = [];
  const deletedFonts = [];
  document.fonts = {
    add(face) { addedFonts.push(face); },
    delete(face) { deletedFonts.push(face); },
  };
  window.FontFace = FakeFontFace;
  window.MutationObserver = undefined;
  window.requestAnimationFrame = (fn) => window.setTimeout(fn, 16);
  window.cancelAnimationFrame = (id) => window.clearTimeout(id);
  return { window, document, addedFonts, deletedFonts };
}

test('assistant markdown blocks, code protection, user bubble, composer', () => {
  const { window, document, addedFonts } = makeDom(`
    <div class="TG6RcG_markdown" id="md">
      <p id="p1">React یک کتابخانه است</p>
      <p id="p2">This is an English sentence with یک کلمه فارسی.</p>
      <p id="p3">فقط کد: <code id="inline-code">npm install</code></p>
      <ul id="list1"><li>نصب کنید</li><li>npm install</li></ul>
      <pre id="pre1"><code id="code1">npm install</code></pre>
      <blockquote id="q1"><p id="q1p">Hello from a quote</p></blockquote>
    </div>
    <div class="VWRTrq_userStack" id="stack1"><div id="bubble1" data-message-bubble>سلام Hello</div></div>
    <div id="composer1" data-composer-input contenteditable="true">React یک کتابخانه است</div>
    <div id="composer2" data-composer-input contenteditable="true">English <span data-composer-command style="display:none">سلام</span></div>
    <div id="placeholder1" data-composer-placeholder>Send a message</div>
  `);
  const runtime = createRuntime(document, window);
  const stop = runtime.start();

  assert.equal(addedFonts.length, 8);
  assert.equal(document.getElementById('md').classList.contains('dsh-pt-font'), true);
  assert.equal(document.getElementById('p1').classList.contains('dsh-pt-dir-rtl'), true);
  assert.equal(document.getElementById('p2').classList.contains('dsh-pt-dir-ltr'), true);
  assert.equal(document.getElementById('p3').classList.contains('dsh-pt-dir-rtl'), true);
  assert.equal(document.getElementById('list1').classList.contains('dsh-pt-dir-rtl'), true);
  assert.equal(document.getElementById('list1').getAttribute('dir'), 'rtl');
  assert.equal(document.getElementById('inline-code').hasAttribute('dir'), false);
  assert.equal(document.getElementById('inline-code').classList.contains('dsh-pt-font'), false);
  assert.equal(document.getElementById('pre1').hasAttribute('dir'), false);
  assert.equal(document.getElementById('q1p').classList.contains('dsh-pt-dir-ltr'), true);

  assert.equal(document.getElementById('stack1').classList.contains('dsh-pt-font'), true);
  assert.equal(document.getElementById('stack1').classList.contains('dsh-pt-dir-rtl'), false);
  assert.equal(document.getElementById('bubble1').classList.contains('dsh-pt-dir-rtl'), true);

  assert.equal(document.getElementById('composer1').classList.contains('dsh-pt-dir-rtl'), true);
  assert.equal(document.getElementById('composer2').classList.contains('dsh-pt-dir-ltr'), true);
  assert.equal(document.getElementById('composer2').getAttribute('dir'), 'ltr');
  assert.equal(document.getElementById('placeholder1').classList.contains('dsh-pt-font'), true);

  stop();
  assert.equal(document.getElementById('p1').hasAttribute('dir'), false);
  assert.equal(document.getElementById('p1').classList.contains('dsh-pt-dir-rtl'), false);
  assert.equal(document.querySelector('#dsh-pt-style'), null);
});

test('todo panel and ongoing goal bar are covered', () => {
  const { window, document } = makeDom(`
    <section data-testid="todo-panel" id="todo">
      <div>
        <button id="todo-head">
          <span aria-hidden="true"><svg></svg></span>
          <span>To-dos</span>
          <span>1 done · 2 pending</span>
        </button>
        <ul>
          <li id="todo-rtl"><span role="img" aria-label="pending"><svg></svg></span><span>نصب کتابخانه</span></li>
          <li id="todo-ltr"><span>npm install dependencies</span></li>
        </ul>
      </div>
    </section>
    <div data-goal-bar id="goal">
      <div>
        <span><svg></svg></span>
        <span id="goal-label">Ongoing Goal</span>
        <span id="goal-objective">پیاده‌سازی پلاگین فارسی‌سازی</span>
        <div><button><svg></svg></button></div>
      </div>
      <div><textarea id="goal-edit">سلام Hello</textarea></div>
    </div>
  `);
  const runtime = createRuntime(document, window);
  runtime.start();

  assert.equal(document.getElementById('todo').classList.contains('dsh-pt-font'), true);
  const injectedCss = document.getElementById('dsh-pt-style').textContent;
  assert.ok(injectedCss.includes('[data-testid="todo-panel"] ul'));
  assert.ok(injectedCss.includes('overflow-x: hidden !important'));
  assert.equal(document.getElementById('todo-head').classList.contains('dsh-pt-dir-ltr'), true);
  assert.equal(document.getElementById('todo-rtl').classList.contains('dsh-pt-dir-rtl'), true);
  assert.equal(document.getElementById('todo-ltr').classList.contains('dsh-pt-dir-ltr'), true);
  assert.equal(document.getElementById('goal').classList.contains('dsh-pt-font'), true);
  assert.equal(document.getElementById('goal-label').classList.contains('dsh-pt-dir-ltr'), true);
  assert.equal(document.getElementById('goal-objective').classList.contains('dsh-pt-dir-rtl'), true);
  assert.equal(document.getElementById('goal-edit').classList.contains('dsh-pt-dir-rtl'), true);
  runtime.stop();
});

test('memory roots, portals, inputs and nested text blocks', () => {
  const { window, document } = makeDom(`
    <div class="pm-root pm-side-root" id="pm1">
      <div class="pm-mc" data-memory-id="m1">
        <p class="pm-mc-text" id="mem-rtl">FACT: کاربر پلاگین فارسی می‌خواهد</p>
        <p class="pm-mc-text" id="mem-ltr">This is an English memory fact with یک واژه.</p>
      </div>
      <p class="pm-suggestion-line" id="sugg"><strong class="pm-suggestion-title" id="sugg-title">عنوان</strong><span>متن توضیحی</span></p>
      <div class="pm-tile-title" id="tile">کارت حافظه</div>
      <input id="mem-search" type="search" value="سلام Hello" />
      <input id="mem-url" type="url" value="https://example.com/سلام" />
    </div>
    <div class="pm-root pm-dialog-root" id="pm-dialog">
      <div role="dialog"><p id="dlg-text">متن دیالوگ حافظه</p></div>
    </div>
  `);
  const runtime = createRuntime(document, window);
  runtime.start();

  assert.equal(document.getElementById('pm1').classList.contains('dsh-pt-font'), true);
  assert.equal(document.getElementById('pm1').classList.contains('dsh-pt-dir-rtl'), false);
  assert.equal(document.getElementById('mem-rtl').classList.contains('dsh-pt-dir-rtl'), true);
  assert.equal(document.getElementById('mem-ltr').classList.contains('dsh-pt-dir-ltr'), true);
  assert.equal(document.getElementById('sugg').classList.contains('dsh-pt-dir-rtl'), true);
  assert.equal(document.getElementById('sugg-title').classList.contains('dsh-pt-dir-rtl'), false);
  assert.equal(document.getElementById('tile').classList.contains('dsh-pt-dir-rtl'), true);
  assert.equal(document.getElementById('mem-search').classList.contains('dsh-pt-dir-rtl'), true);
  assert.equal(document.getElementById('mem-url').classList.contains('dsh-pt-font'), false);
  assert.equal(document.getElementById('mem-url').hasAttribute('dir'), false);
  assert.equal(document.getElementById('pm-dialog').classList.contains('dsh-pt-font'), true);
  assert.equal(document.getElementById('dlg-text').classList.contains('dsh-pt-dir-rtl'), true);
  runtime.stop();
});

test('snitch overrides plaintext direction and panel font, skipping the narrator prefix', () => {
  const { window, document } = makeDom(`
    <div id="snitch-panel" data-four-role-narrator-panel dir="rtl" style="direction:rtl;font-family:IRANYekan">
      <div id="snitch-title">Snitch reports</div>
      <div id="snitch-status" data-four-role-narrator-status><span>Phase: Ready</span><span>Step: 3</span></div>
      <div data-four-role-narrator-letter>
        <div data-four-role-narrator-item>
          <div id="meta1" data-four-role-narrator-meta style="direction:rtl;text-align:right">۱۴۰۵/۰۹/۲۹ · ۱۰:۰۰</div>
          <p id="sn1" style="unicode-bidi:plaintext;font-family:IRANYekan"><strong>ناظر:</strong> React یک کتابخانه است</p>
        </div>
        <div data-four-role-narrator-item>
          <div id="meta2" data-four-role-narrator-meta>۱۴۰۵/۰۹/۲۹ · ۱۰:۰۱</div>
          <p id="sn2" style="unicode-bidi:plaintext;font-family:IRANYekan"><strong>ناظر:</strong> This is a mostly English message with یک کلمه.</p>
        </div>
      </div>
    </div>
    <button id="snitch-toggle" data-four-role-narrator-toggle>Snitch</button>
  `);
  const runtime = createRuntime(document, window);
  runtime.start();

  assert.equal(document.getElementById('snitch-panel').classList.contains('dsh-pt-font'), true);
  assert.equal(document.getElementById('sn1').classList.contains('dsh-pt-dir-rtl'), true);
  assert.equal(document.getElementById('sn2').classList.contains('dsh-pt-dir-ltr'), true);
  assert.equal(document.getElementById('snitch-status').classList.contains('dsh-pt-dir-ltr'), true);
  assert.equal(document.getElementById('snitch-title').classList.contains('dsh-pt-dir-ltr'), true);
  assert.equal(document.getElementById('meta1').classList.contains('dsh-pt-dir-rtl'), false);
  assert.equal(document.getElementById('meta1').classList.contains('dsh-pt-dir-ltr'), false);
  assert.equal(document.getElementById('snitch-toggle').classList.contains('dsh-pt-font'), true);
  runtime.stop();
});

test('stop restores original dir attributes and removes injected style and fonts', () => {
  const { window, document, deletedFonts } = makeDom(`
    <div class="TG6RcG_markdown">
      <p id="fixed" dir="ltr">سلام دنیا</p>
      <p id="plain">سلام دنیا</p>
    </div>
  `);
  const runtime = createRuntime(document, window);
  runtime.start();
  assert.equal(document.getElementById('fixed').getAttribute('dir'), 'rtl');
  assert.equal(document.getElementById('plain').getAttribute('dir'), 'rtl');
  assert.ok(document.getElementById('dsh-pt-style'));
  runtime.stop();
  assert.equal(document.getElementById('fixed').getAttribute('dir'), 'ltr');
  assert.equal(document.getElementById('plain').hasAttribute('dir'), false);
  assert.equal(document.getElementById('dsh-pt-style'), null);
  assert.equal(deletedFonts.length, 8);
  assert.equal(runtime.getState().managedDirections, 0);
});

test('repeated scans do not rewrite unchanged dir attributes or classes', () => {
  const { window, document } = makeDom(`
    <section data-testid="todo-panel" id="todo">
      <div>
        <button id="todo-head"><span>To-dos</span><span>1 done · 2 pending</span></button>
        <ul><li id="todo-item"><span>نصب کتابخانه</span></li></ul>
      </div>
    </section>
    <div class="TG6RcG_markdown"><p id="para">سلام دنیا</p></div>
  `);
  const runtime = createRuntime(document, window);
  runtime.start();
  const targets = ['todo-head', 'todo-item', 'para'].map((id) => document.getElementById(id));
  let writes = 0;
  for (const element of targets) {
    const originalSet = element.setAttribute.bind(element);
    const originalRemove = element.removeAttribute.bind(element);
    element.setAttribute = (...args) => { writes += 1; return originalSet(...args); };
    element.removeAttribute = (...args) => { writes += 1; return originalRemove(...args); };
  }
  for (let i = 0; i < 25; i += 1) runtime.scan();
  assert.equal(writes, 0);
  assert.equal(targets[0].getAttribute('dir'), 'ltr');
  assert.equal(targets[1].getAttribute('dir'), 'rtl');
  assert.equal(targets[2].getAttribute('dir'), 'rtl');

  // A real direction change still writes exactly one dir attribute.
  targets[1].textContent = 'npm install dependencies';
  runtime.scan();
  assert.equal(targets[1].getAttribute('dir'), 'ltr');
  assert.equal(targets[1].classList.contains('dsh-pt-dir-ltr'), true);
  assert.equal(targets[1].classList.contains('dsh-pt-dir-rtl'), false);
  runtime.stop();
});
