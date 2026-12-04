const syllableEnding = /(?:[eaɔ]ɪ|[əa]ʊ|[ɪeʊ]ə|[iɪeæaɑɒɔʊuʌɜə]ː?)[^iɪeæaɑɒɔʊuʌɜə]*$/u;

function pronunciationKey(entry, sound) {
  const ipa = entry.ipa.trim();
  if (entry.type!=='word' || !ipa || /[\s;/]/u.test(ipa)) return '';
  if (sound==='same') return ipa.replace(/^ˈ/u,'').replaceAll('.','');
  return ipa.replace(/[ˈˌ.]/gu,'').match(syllableEnding)?.[0] || '';
}

export function dictationCandidates(entries, {units, marked, type='all', sound='all'}) {
  const candidates = entries.filter(entry =>
    units.has(entry.unit) && (!marked || marked.has(entry.id)) && (type==='all' || entry.type===type));
  if (sound==='all') return candidates;
  const counts = new Map();
  const keys = candidates.map(entry=>pronunciationKey(entry,sound));
  for (const key of keys) if (key) counts.set(key,(counts.get(key) ?? 0)+1);
  return candidates.filter((entry,index)=>counts.get(keys[index])>1);
}

export function selectDictationIds(entries, {excluded, limit=null, random}) {
  if (limit!==null && (!Number.isSafeInteger(limit) || limit<1)) return [];
  const ids = entries.filter(entry=>!excluded.has(entry.id)).map(entry=>entry.id);
  if (random) {
    for (let end=ids.length-1;end>0;end--) {
      const index=Math.floor(random()*(end+1));
      [ids[end],ids[index]]=[ids[index],ids[end]];
    }
  }
  return limit===null ? ids : ids.slice(0,limit);
}
