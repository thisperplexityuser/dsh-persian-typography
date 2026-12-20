import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire('D:/DSH/home/profiles/desktop/package.json');
const { parseHTML } = require('linkedom');

test('built client.js registers the loader module and returns an applicable plugin', () => {
  const { window, document } = parseHTML('<!doctype html><html><head></head><body><div id="md" class="TG6RcG_markdown"><p id="p">سلام دنیا</p></div></body></html>');
  document.fonts = { add() {}, delete() {} };
  window.FontFace = class FakeFontFace { load() { return Promise.resolve(this); } };
  window.MutationObserver = undefined;
  const recorded = [];
  window.__ModuleLoader__ = {
    load(definition) { recorded.push(definition); },
  };
  const source = fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8');
  const context = vm.createContext({
    window,
    document,
    globalThis: window,
    atob,
    console,
    setTimeout,
    clearTimeout,
    FontFace: window.FontFace,
  });
  vm.runInContext(source, context, { filename: 'client.js' });

  assert.equal(recorded.length, 1);
  assert.equal(recorded[0].id, '@local/dsh-persian-typography');
  const plugin = recorded[0].factory(() => { throw new Error('factory must not require modules'); });
  assert.equal(plugin.name, 'dsh-persian-typography');
  assert.deepEqual(Array.from(plugin.inject), ['slots']);

  let disposer = null;
  plugin.apply({
    effect(factory) {
      disposer = factory();
    },
  });
  assert.equal(typeof disposer, 'function');
  assert.equal(document.getElementById('p').getAttribute('dir'), 'rtl');
  assert.equal(document.getElementById('md').classList.contains('dsh-pt-font'), true);
  assert.ok(document.getElementById('dsh-pt-style'));
  assert.ok(window.__dshPersianTypography);
  assert.equal(window.__dshPersianTypography.getState().loadedFonts, 8);
  disposer();
  assert.equal(document.getElementById('p').hasAttribute('dir'), false);
  assert.equal(document.getElementById('dsh-pt-style'), null);
  assert.equal(window.__dshPersianTypography, undefined);
});
