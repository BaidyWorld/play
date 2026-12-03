import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bookId, bookStorageKey, loadBook} from '../books.mjs';
import {entries as grade3Entries} from '../vocabulary.mjs';
import {entries as grade5Entries, units as grade5Units} from '../books/grade5/vocabulary.mjs';

test('existing addresses and learning records still select the original third-grade book', async () => {
  assert.equal(bookId(null), 'grade3');
  assert.equal(bookId('unknown'), 'grade3');
  assert.equal(bookStorageKey('grade3', 'progress'), 'english-notebook-progress-v1');
  assert.equal(bookStorageKey('grade3', 'view'), 'english-notebook-view-v1');
  const original = await loadBook('grade3');
  assert.equal(original.entries, grade3Entries);
  assert.equal(original.textbookClips['u1-1'].src, './audio/textbook/words/u1-1.mp3');
  assert.ok(original.memoryGroups.every(group => group.ids.every(id => original.entries.some(entry => entry.id === id))));
});

test('grade-five learning and navigation storage keys are separate', () => {
  assert.equal(bookId('grade5'), 'grade5');
  assert.notEqual(bookStorageKey('grade3', 'progress'), bookStorageKey('grade5', 'progress'));
  assert.notEqual(bookStorageKey('grade3', 'view'), bookStorageKey('grade5', 'view'));
});

test('the grade-five word list covers the eight units and the proper-noun appendix', () => {
  assert.deepEqual(grade5Units.map(unit => unit.id), [1, 2, 3, 4, 5, 6, 7, 8, 0]);
  assert.deepEqual(grade5Units.map(unit => grade5Entries.filter(entry => entry.unit === unit.id).length),
    [17, 18, 15, 18, 13, 16, 16, 11, 8]);
  assert.equal(grade5Entries[0].word, 'go jogging');
  assert.equal(grade5Entries.filter(entry => entry.starred).length, 33);
  assert.equal(new Set(grade5Entries.map(entry => entry.id)).size, 132);
  assert.ok(grade5Entries.every(entry => entry.ipa && entry.meaning && entry.speak));
});

test('grade-five memory groups and recordings resolve to the selected book', async () => {
  const book = await loadBook('grade5');
  assert.equal(book.entries, grade5Entries);
  assert.deepEqual(book.memoryGroups.flatMap(group => group.ids), book.entries.map(entry => entry.id));
  assert.ok(book.memoryGroups.every(group => group.ids.length <= 6));
  const recorded = book.entries.filter(entry => entry.unit > 0 && entry.word !== 'stay');
  assert.deepEqual(Object.keys(book.textbookClips).sort(), recorded.map(entry => entry.id).sort());
  for (const entry of recorded) {
    const clip = book.textbookClips[entry.id];
    assert.ok(clip, entry.word);
    assert.equal(clip.unit, entry.unit);
    assert.equal(clip.src, `./books/grade5/audio/words/${entry.id}.mp3`);
    assert.ok(readFileSync(new URL(clip.src, new URL('../', import.meta.url))).length > 1000, entry.word);
  }
});
