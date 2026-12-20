import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeUrl, parseStored, formatBookmark, createBookmark } from './bookmarks.ts';

test('URL with and without https:// normalises to the same value', () => {
  const a = normalizeUrl('www.example.com');
  const b = normalizeUrl('https://www.example.com');
  assert.equal(a, 'https://www.example.com');
  assert.equal(a, b);
  assert.equal(normalizeUrl('not a url'), null);
  assert.equal(normalizeUrl('javascript:alert(1)'), null);
});

test('parseStored recovers from empty, corrupted, legacy and non-array values', () => {
  assert.deepEqual(parseStored(null), []);
  assert.deepEqual(parseStored(''), []);
  assert.deepEqual(parseStored('{not json'), []);
  assert.deepEqual(parseStored('{"url":"https://a.com","slug":"mona-1"}'), []);
  assert.deepEqual(parseStored('"str"'), []);
  assert.deepEqual(parseStored('["https://a.com", 5, null]'), []);
});

test('parseStored keeps valid entries and drops malformed ones', () => {
  const raw = JSON.stringify([
    { url: 'https://a.com', slug: 'mona-7fk2' },
    { url: 'https://b.com' },
    { url: 'javascript:alert(1)', slug: 'mona-xxxx' },
    null,
  ]);
  assert.deepEqual(parseStored(raw), [{ url: 'https://a.com', slug: 'mona-7fk2' }]);
});

test('bookmark formats as "<url> :: <slug>"', () => {
  assert.equal(
    formatBookmark({ url: 'https://www.example.com', slug: 'mona-7fk2' }),
    'https://www.example.com :: mona-7fk2',
  );
  const b = createBookmark('example.com', []);
  assert.match(b!.slug, /^mona-[0-9A-Za-z]{4}$/);
});
