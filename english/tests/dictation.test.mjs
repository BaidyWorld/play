import test from 'node:test';
import assert from 'node:assert/strict';
import {takeRound, dictationEntries, pronunciationGroups, orderDictation} from '../v2/dictation.mjs';
import {entries} from '../vocabulary.mjs';

test('dictation can combine selected units, then limit by the existing entry type or review flags', () => {
  const words = dictationEntries(entries, {units: [6, 1], type: 'word'});
  assert.equal(words[0].word, 'happy');
  assert.ok(words.some(entry => entry.unit === 6));
  assert.ok(words.every(entry => [1, 6].includes(entry.unit) && entry.type === 'word'));
  assert.deepEqual(dictationEntries(entries, {units: [6, 1], reviewIds: [words.at(-1).id]}), [words.at(-1)]);
  assert.deepEqual(dictationEntries(entries, {units: []}), []);
});

test('homophones ignore stress but preserve vowel length, and near sounds require a real phonetic difference', () => {
  const model = [
    {id: 'too', word: 'too', ipa: 'tuː', type: 'word'},
    {id: 'two', word: 'two', ipa: 'ˈtuː', type: 'word'},
    {id: 'shoe', word: 'shoe', ipa: 'ʃuː', type: 'word'},
    {id: 'short', word: 'short vowel', ipa: 'tʊ', type: 'word'},
    {id: 'long', word: 'longer word', ipa: 'tʊtə', type: 'word'},
  ];
  assert.deepEqual(pronunciationGroups(model, 'same').map(group => group.ids), [['too', 'two']]);
  const similar = pronunciationGroups(model, 'similar').find(group => group.id === 'too');
  assert.deepEqual(similar.ids, ['too', 'shoe']);
  assert.ok(pronunciationGroups(entries, 'same').some(group =>
    group.ids.map(id => entries.find(entry => entry.id === id).word).join(',') === 'I,eye'));
});

test('near sounds include textbook words with a shared ending across different word lengths', () => {
  const family = entries.filter(entry => entry.unit === 2);
  const groups = pronunciationGroups(family, 'similar');
  const groupFor = word => groups.find(group => group.label === word)?.ids ?? [];
  assert.ok(groupFor('father').includes(family.find(entry => entry.word === 'grandfather').id));
  assert.ok(groupFor('mother').includes(family.find(entry => entry.word === 'grandmother').id));
  assert.ok(!groupFor('father').includes(family.find(entry => entry.word === 'mother').id));
});

test('ordered, shuffled and full rounds preserve IDs without modifying the source', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
  assert.deepEqual(orderDictation(ids, 'ordered'), ids);
  const shuffled = orderDictation(ids, 'random', () => 0);
  assert.deepEqual(shuffled, ['b', 'c', 'd', 'e', 'f', 'a']);
  assert.deepEqual(ids, ['a', 'b', 'c', 'd', 'e', 'f']);
  assert.deepEqual(takeRound(shuffled, 0, 2).ids, ['b', 'c']);
  assert.deepEqual(takeRound(ids, 0, ids.length).ids, ids);
});
