import {splitPhonics} from './phonics.mjs';

export function worksheetParts(text, fillBlanks=false) {
  const parts=splitPhonics(text);
  if (!fillBlanks) return parts;
  const masked=text.replace(/[a-z]+/gi,word=>word.length===1?'_':[...word].map((letter,index)=>
    index>0&&(word.length===2||index<word.length-1&&index%2===1)?'_':letter).join(''));
  let offset=0;
  return parts.map(part=>{
    const result={...part,text:masked.slice(offset,offset+part.text.length)};
    offset+=part.text.length;
    return result;
  });
}

export function worksheetIPA(ipa, fillBlanks=false) {
  if (!fillBlanks) return ipa;
  return ipa.replace(/(?:[aeiouæɑɒʌəɜɛɪʊɔɐɚɝ]ː?)+/g,'____');
}
