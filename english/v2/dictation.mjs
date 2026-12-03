import {startRound} from '../core.mjs';

export function takeRound(ids, offset, size) {
  return {...startRound([]), ids: ids.slice(offset, offset + size)};
}

export function dictationEntries(entries, {units, type = 'all', reviewIds = null}) {
  const selectedUnits = new Set(units);
  const review = reviewIds && new Set(reviewIds);
  return entries.filter(entry => selectedUnits.has(entry.unit) &&
    (type === 'all' || entry.type === type) && (!review || review.has(entry.id)));
}

export function orderDictation(ids, order, random = Math.random) {
  const ordered = [...ids];
  if (order === 'random') {
    for (let i = ordered.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
    }
  }
  return ordered;
}

const phonemePattern = /tʃ|dʒ|aɪ|aʊ|eɪ|əʊ|ɔɪ|ɪə|eə|ʊə|.ː|./gu;
const vowelPattern = /^[aeiouæɑɒɔəɜɪʊʌ]/u;

function areSimilar(first, second) {
  if (first.key === second.key) return false;
  if (first.rhyme && first.rhyme === second.rhyme) return true;
  return first.sounds.length >= 3 && first.sounds.length === second.sounds.length &&
    first.sounds.filter((sound, index) => sound !== second.sounds[index]).length === 1;
}

export function pronunciationGroups(entries, mode) {
  const words = entries.filter(entry => entry.type === 'word' && !entry.ipa.includes(';')).map(entry => {
    const sounds = entry.ipa.replace(/[ˈˌ\s]/gu, '').match(phonemePattern) || [];
    // A final unstressed schwa alone is too common to identify a shared ending.
    const vowel = sounds.findLastIndex(sound => sound !== 'ə' && vowelPattern.test(sound));
    const rhyme = vowel < 0 ? '' : sounds.slice(vowel).join(' ');
    return {entry, sounds, key: sounds.join(' '), rhyme};
  });
  if (mode === 'same') {
    const groups = new Map();
    for (const word of words) {
      if (!groups.has(word.key)) groups.set(word.key, []);
      groups.get(word.key).push(word.entry);
    }
    return [...groups.values()].filter(group => group.length > 1).map(group => ({
      id: group[0].id, label: group.map(entry => entry.word).join(' / '),
      ids: group.map(entry => entry.id),
    }));
  }
  return words.flatMap(anchor => {
    const group = words.filter(word => word === anchor || areSimilar(anchor, word));
    return group.length < 2 ? [] : [{
      id: anchor.entry.id, label: anchor.entry.word, ids: group.map(word => word.entry.id),
    }];
  });
}
