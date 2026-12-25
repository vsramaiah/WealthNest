import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  esc,
  formatCurrency,
  parseMoney,
  dateText,
  detailDate,
  today,
  backupTimestamp,
  identifierHash,
} from '../js/formatters.js';

test('esc escapes HTML special characters safely', () => {
  assert.equal(esc('<a href="x">O\'Reilly & Co</a>'), '&lt;a href=&quot;x&quot;&gt;O&#39;Reilly &amp; Co&lt;/a&gt;');
  assert.equal(esc(null), '');
});

test('formatCurrency and parseMoney handle Indian Rupee formatting', () => {
  assert.match(formatCurrency(123456.5), /1,23,456\.5/);
  assert.equal(parseMoney('₹1,23,456.50'), 123456.5);
  assert.ok(Number.isNaN(parseMoney('')));
});

test('date helpers format ISO dates and timestamps reliably', () => {
  assert.equal(detailDate('2026-12-25'), '25-12-2026');
  assert.equal(detailDate(''), 'Not set');
  assert.equal(dateText('invalid'), 'Not set');
  assert.match(today(), /^\d{4}-\d{2}-\d{2}$/);
  assert.match(backupTimestamp(), /^\d{8}T\d{6}$/);
});

test('identifierHash prefixes non-empty identifiers with #', () => {
  assert.equal(identifierHash('1234'), '#1234');
  assert.equal(identifierHash('   '), '');
});
