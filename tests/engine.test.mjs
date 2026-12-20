import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeText, detectDirection } from '../src/engine.js';

test('pure Persian is rtl', () => {
  assert.equal(detectDirection('سلام، حال شما چطور است؟'), 'rtl');
});

test('mixed sentence starting with English stays rtl when Persian weight dominates', () => {
  const result = analyzeText('React یک کتابخانه است');
  assert.equal(result.direction, 'rtl');
  assert.equal(result.rtl, 3);
  assert.equal(result.ltr, 1);
});

test('mixed sentence starting with Persian is ltr when English weight dominates', () => {
  const result = analyzeText('This is an English sentence with یک کلمه فارسی.');
  assert.equal(result.direction, 'ltr');
  assert.equal(result.rtl, 3);
  assert.equal(result.ltr, 6);
});

test('technical abbreviations are ignored but ordinary Latin words count', () => {
  const result = analyzeText('Docker را نصب کنید و سپس npm install را اجرا کنید');
  assert.equal(result.direction, 'rtl');
  assert.equal(result.tokens.includes('npm'), false);
  assert.equal(result.tokens.includes('Docker'), true);
  assert.equal(result.tokens.includes('install'), true);
  assert.equal(result.rtl, 8);
  assert.equal(result.ltr, 2);
});

test('tie breaks by first strong token in order', () => {
  const rtlFirst = analyzeText('سلام Hello');
  assert.equal(rtlFirst.direction, 'rtl');
  assert.equal(rtlFirst.rtl, 1);
  assert.equal(rtlFirst.ltr, 1);
  assert.equal(rtlFirst.tieBreak, 'rtl');

  const ltrFirst = analyzeText('Hello سلام');
  assert.equal(ltrFirst.direction, 'ltr');
  assert.equal(ltrFirst.tieBreak, 'ltr');
});

test('numbers, punctuation, emoji, URLs and code-only text are neutral', () => {
  assert.equal(detectDirection('12345 67.89'), null);
  assert.equal(detectDirection('😀 🎉 ✅'), null);
  assert.equal(detectDirection('https://example.com/some/path'), null);
  assert.equal(detectDirection('npm git api'), null);
  assert.equal(detectDirection('npm install'), 'ltr');
  assert.equal(detectDirection('   '), null);
  assert.equal(detectDirection(''), null);
});

test('Persian text with digits remains rtl', () => {
  const result = analyzeText('نسخهٔ 2.0 منتشر شد');
  assert.equal(result.direction, 'rtl');
  assert.deepEqual(result.tokens, ['نسخهٔ', 'منتشر', 'شد']);
});

test('single words use their own script', () => {
  assert.equal(detectDirection('React'), 'ltr');
  assert.equal(detectDirection('سلام'), 'rtl');
});

test('file names, paths, email and semver tokens are ignored', () => {
  const result = analyzeText('README.md C:\\project\\app.ts user@example.com v1.2.3 سلام');
  assert.equal(result.direction, 'rtl');
  assert.deepEqual(result.tokens, ['سلام']);
  assert.equal(result.rtl, 1);
  assert.equal(result.ltr, 0);
});

test('mixed-letter token receives fractional weight', () => {
  const result = analyzeText('Aسس');
  assert.equal(result.direction, 'rtl');
  assert.ok(Math.abs(result.rtl - 2 / 3) < 1e-9);
  assert.ok(Math.abs(result.ltr - 1 / 3) < 1e-9);
});
