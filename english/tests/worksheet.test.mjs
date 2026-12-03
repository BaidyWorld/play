import test from 'node:test';
import assert from 'node:assert/strict';
import {worksheetParts,worksheetIPA} from '../worksheet.mjs';
import {splitPhonics} from '../phonics.mjs';
import {entries} from '../vocabulary.mjs';

test('printable full words retain the exact existing phonics colors and spelling', () => {
  for (const entry of entries) assert.deepEqual(worksheetParts(entry.word),splitPhonics(entry.word));
});

test('fill-in words hide letters while preserving phonics boundaries and punctuation', () => {
  assert.equal(worksheetParts('happy',true).map(part=>part.text).join(''),'h_p_y');
  assert.equal(worksheetParts('I am OK.',true).map(part=>part.text).join(''),'_ a_ O_.');
  for (const entry of entries) {
    const parts=worksheetParts(entry.word,true),original=splitPhonics(entry.word);
    const masked=parts.map(part=>part.text).join('');
    assert.ok(masked.includes('_'),entry.word);
    assert.equal(masked.length,entry.word.length,entry.word);
    assert.deepEqual(parts.map(part=>part.kind),original.map(part=>part.kind));
    for (let index=0;index<entry.word.length;index++) {
      if (masked[index]==='_') assert.match(entry.word[index],/[a-z]/i);
      else assert.equal(masked[index],entry.word[index]);
    }
  }
});


test('IPA fill-in hides whole vowel sequences and retains consonants, stress and separators', () => {
  assert.equal(worksheetIPA('ˈhæpi',true),'ˈh____p____');
  assert.equal(worksheetIPA('ˌəʊˈkeɪ',true),'ˌ____ˈk____');
  assert.equal(worksheetIPA('tʃaɪld; ˈtʃɪldrən',true),'tʃ____ld; ˈtʃ____ldr____n');
  assert.equal(worksheetIPA('ɑː',true),'____');
  for (const entry of entries) {
    assert.equal(worksheetIPA(entry.ipa),entry.ipa);
    const masked=worksheetIPA(entry.ipa,true);
    assert.ok(masked.includes('____'),entry.word);
    assert.ok(!masked.includes('ː'),`No detached length marks: ${entry.word}`);
    assert.equal([...masked].filter(char=>'ˈˌ ;'.includes(char)).join(''),[...entry.ipa].filter(char=>'ˈˌ ;'.includes(char)).join(''));
  }
});
