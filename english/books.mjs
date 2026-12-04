import {entries as grade3Entries, units as grade3Units} from './vocabulary.mjs';
import {textbookClips as grade3Clips, textbookUnits as grade3Recordings} from './textbook-audio.mjs';
import {memoryGroups as grade3Groups} from './memory.mjs';
import {examples as grade3Examples} from './examples.mjs';

export function bookId(value) {
  return value === 'grade5' ? 'grade5' : 'grade3';
}

export function bookStorageKey(book, field) {
  return `english-notebook-${field}-v1${book === 'grade5' ? '-grade5' : ''}`;
}

export async function loadBook(id) {
  if (id !== 'grade5') {
    const idByWord = new Map(grade3Entries.map(entry => [entry.word, entry.id]));
    return {
      label: '三年级上册',
      entries: grade3Entries,
      units: grade3Units,
      textbookClips: grade3Clips,
      textbookUnits: grade3Recordings,
      examples: grade3Examples,
      memoryKinds: {sound: '相似拼写与读音', relation: '对照与词形变化', scene: '场景联想'},
      memoryGroups: grade3Groups.map(group => ({...group, ids: group.words.map(word => idByWord.get(word))})),
    };
  }

  const [{entries, units}, {textbookClips, textbookUnits}] = await Promise.all([
    import('./books/grade5/vocabulary.mjs'),
    import('./books/grade5/textbook-audio.mjs'),
  ]);
  const memoryGroups = units.flatMap(unit => {
    const unitEntries = entries.filter(entry => entry.unit === unit.id);
    const groupSize = 6;
    return Array.from({length: Math.ceil(unitEntries.length / groupSize)}, (_, index) => ({
      id: `unit-${unit.id}-${index+1}`,
      kind: 'unit',
      title: `${unit.id ? `Unit ${unit.id} · ` : ''}${unit.title}${unitEntries.length > groupSize ? `（${index+1}）` : ''}`,
      ids: unitEntries.slice(index*groupSize, (index+1)*groupSize).map(entry => entry.id),
    }));
  });
  return {
    label: '五年级上册', entries, units, textbookClips, textbookUnits, examples: {},
    memoryKinds: {unit: '课本单元'},
    memoryGroups,
  };
}
