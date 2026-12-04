import {bookId, bookStorageKey, loadBook} from './books.mjs?v=unit-recording-20261204';
import {worksheetParts,worksheetIPA} from './worksheet.mjs?v=print-ipa-20261109';
import {printTableLayout} from './print-layout.mjs';
import {dictationCandidates, selectDictationIds} from './dictation.mjs';
import {startRound, revealAnswer, markAnswer, moveQuestion, parseProgress, applyResults, chooseVoice, voicesForAccent, parseVoiceSettings} from './core.mjs?v=full-dictation-20261204';

const bookUrl = new URL(window.location.href);
const activeBook = bookId(bookUrl.searchParams.get('book'));
const root = document.querySelector('#app');
const bookPicker = document.querySelector('#book-select');
bookPicker.value = activeBook;
bookPicker.addEventListener('change', () => {
  const url = new URL(window.location.href);
  if (bookPicker.value === 'grade3') url.searchParams.delete('book');
  else url.searchParams.set('book', bookPicker.value);
  url.searchParams.delete('print');
  url.hash = '';
  bookPicker.value = activeBook;
  window.location.assign(url);
});
const book = await loadBook(activeBook).catch(error => {
  root.innerHTML = '<p class="notice" role="alert">课本暂时无法加载。可以刷新页面，或在「我的课本」切换。</p>';
  throw error;
});
const {entries, units, textbookClips, textbookUnits, memoryGroups, memoryKinds, examples} = book;
const hasExamples = Object.keys(examples).length > 0;
const recordedClips = Object.values(textbookClips);
const doubleReading = recordedClips.length > 0 && recordedClips.every(clip => clip.readings === 2);
const hasUnrecordedEntries = entries.some(entry => !textbookClips[entry.id]);

document.title = `小小英语本 · ${book.label}`;
document.querySelector('.brand').href = activeBook === 'grade5' ? './?book=grade5' : './';
document.querySelector('#print-description').textContent = `选择${book.label}的单元和词条，按 A4 纸排版。`;
document.querySelector('#worksheet-title').value = `${book.label}英语练习`;
document.querySelector('#source-select option[value="textbook"]').textContent = doubleReading ? '教材原声（双读）' : '教材原声';

const icons = {
  sound:'<path d="m11 5-6 4H2v6h3l6 4V5Z"/><path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  book:'<path d="M4 3h15v18H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M7 3v18m4-12h4m-4 4h4"/>',
  pencil:'<path d="m16 3 5 5-12 12-6 1 1-6L16 3Z"/><path d="m13 6 5 5M4 15l5 5"/>',
  star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>',
  eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  hide:'<path d="m3 3 18 18M10.6 5.1 12 5c6 0 10 7 10 7a21 21 0 0 1-3.6 4.1M6 6.1A23 23 0 0 0 2 12s4 7 10 7a12 12 0 0 0 5-1.2M10 10a3 3 0 0 0 4 4"/>',
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
  back:'<path d="M20 12H4m6-6-6 6 6 6"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  repeat:'<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 6a8 8 0 0 1 13 2M4.9 16a8 8 0 0 0 13 2"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.1"/>',
  chevron:'<path d="m9 5 7 7-7 7"/>',
};
const icon = (name, size=18, filled=false) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${filled?'currentColor':'none'}" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const esc = value => String(value).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const phonicsLabels = {vowel:'元音字母',group:'字母组合，结合整词听发音',silent:'本词中不单独发音'};
function coloredWord(text,fillBlanks=false) {
  return worksheetParts(text,fillBlanks).map(part=>part.kind==='plain'?esc(part.text):`<span class="ph-${part.kind}" title="${phonicsLabels[part.kind]}">${esc(part.text)}</span>`).join('');
}
function phonicsLegend() {
  return `<div class="phonics-legend" aria-label="自然拼读着色说明"><strong><button class="phonics-toggle" type="button" data-action="toggle-phonics" aria-pressed="${phonicsEnabled}">着色<span class="phonics-toggle-mark" aria-hidden="true">${icon('check',12)}</span></button></strong><span><i class="ph-key ph-key-vowel" aria-hidden="true"></i>元音</span><span><i class="ph-key ph-key-group" aria-hidden="true"></i>字母组合</span><span><i class="ph-key ph-key-silent" aria-hidden="true"></i>不单独发音</span><small>看组合，听整词，再动笔。</small></div>`;
}
const byId = new Map(entries.map(e=>[e.id,e]));
const validIds = new Set(byId.keys());
const storageKey = bookStorageKey(activeBook, 'progress');
const voiceStorageKey = 'english-notebook-voice-v1';
const sourceStorageKey = 'english-notebook-audio-source-v1';
const settingsStorageKey = 'english-notebook-settings-expanded-v1';
const viewStorageKey = bookStorageKey(activeBook, 'view');
const phonicsStorageKey = 'english-notebook-phonics-v1';
let progress = {again:[],counts:{},last:[]};
let unitId = 1, filter = 'all', concealed = false, mode = 'study';
let readingSettingsExpanded = false, phonicsEnabled = true;
try {
  readingSettingsExpanded = localStorage.getItem(settingsStorageKey)==='true';
  phonicsEnabled = localStorage.getItem(phonicsStorageKey)!=='off';
  const view=JSON.parse(localStorage.getItem(viewStorageKey)||'null');
  if (view&&units.some(unit=>unit.id===view.unitId)) {
    unitId=view.unitId;
    if (view.mode==='memory') mode='memory';
  }
} catch { storageWarning(); }
document.body.classList.toggle('phonics-off',!phonicsEnabled);
let round = null;
const heardIds = new Set();
let readingQueue = null;
let fittedWordGrid = null, fittedWordWidth = 0;
let memoryQuery = '', practiceContext = '', practiceReturnMode = 'study';
let synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
let currentSpeech = null, stopCurrentRecording = null, speechSerial = 0;
let audioContext, unitRecording;
let audioSource = 'textbook';
try { if (localStorage.getItem(sourceStorageKey)==='system') audioSource='system'; }
catch { storageWarning(); }
let voices = [];
let voiceSettings = {accent:'en-GB',voiceId:''}, voicePreferenceChosen = false;
try { progress = parseProgress(localStorage.getItem(storageKey), validIds); }
catch { storageWarning(); }
try {
  const raw = localStorage.getItem(voiceStorageKey);
  voiceSettings = parseVoiceSettings(raw);
  voicePreferenceChosen = Boolean(raw);
} catch { storageWarning(); }

function storageWarning() {
  const element = document.querySelector('#storage-note');
  element.textContent = '当前浏览器无法保存进度，本次仍可正常练习。请勿关闭页面，或换用普通浏览窗口。';
  element.hidden = false;
}
function persist() {
  try { localStorage.setItem(storageKey, JSON.stringify(progress)); }
  catch { storageWarning(); }
}
function announce(text) { document.querySelector('#announcement').textContent = text; }
function speechNotice(text) {
  const element = document.querySelector('#speech-note');
  element.textContent = text;
  element.hidden = !text;
}
function voiceLabel() {
  if (audioSource==='textbook') {
    const label = doubleReading?'教材原声 · 双读':'教材原声';
    if (unitRecording?.state==='ready') return label+' · 本课原声已就绪';
    if (unitRecording?.state==='loading') return label+' · 正在准备本课原声';
    return label;
  }
  if (!synth) return '此浏览器不支持朗读';
  const accent = voiceSettings.accent === 'en-US' ? '美式' : '英式';
  return chooseVoice(voices, voiceSettings.accent, voiceSettings.voiceId) ? `${accent}发音` : `${accent}语音待就绪`;
}
function updateVoiceStatus() {
  if (synth) {
    try { voices = synth.getVoices(); } catch { voices = []; }
  }
  if (!voicePreferenceChosen) {
    if (voicesForAccent(voices,'en-GB').length) voiceSettings.accent = 'en-GB';
    else if (voicesForAccent(voices,'en-US').length) voiceSettings.accent = 'en-US';
  }
  const available = voicesForAccent(voices,voiceSettings.accent);
  const accentSelect = document.querySelector('#accent-select');
  const voiceSelect = document.querySelector('#voice-select');
  document.querySelector('#source-select').value=audioSource;
  accentSelect.innerHTML=audioSource==='textbook'?'<option value="original">随教材录音</option>':'<option value="en-GB">英式英语</option><option value="en-US">美式英语</option>';
  accentSelect.value = audioSource==='textbook'?'original':voiceSettings.accent;
  accentSelect.disabled = audioSource==='textbook'||!synth;
  voiceSelect.innerHTML = available.length ? `<option value="">自动选择（${esc(available[0].name)}）</option>${available.map(voice=>`<option value="${esc(voice.voiceURI || voice.name)}">${esc(voice.name)}</option>`).join('')}` : '<option value="">暂无此口音的角色</option>';
  const preferred = available.some(voice=>(voice.voiceURI || voice.name) === voiceSettings.voiceId);
  if (audioSource==='textbook') voiceSelect.innerHTML='<option value="">教材录音原角色</option>';
  voiceSelect.value = audioSource==='textbook'?'':preferred?voiceSettings.voiceId:'';
  voiceSelect.disabled = audioSource==='textbook'||!available.length;
  const preview=document.querySelector('#voice-preview');
  preview.disabled=audioSource==='textbook'?!('Audio' in window):!synth;
  preview.textContent=audioSource==='textbook'?'试听原声':'试听角色';
  const help = document.querySelector('#voice-help');
  if (audioSource==='textbook') help.textContent=
    `${doubleReading?'教材原声每条读两遍。':''}口音和角色随教材录音。${hasUnrecordedEntries?'未收录原声的词条会提示改用设备朗读。':''}`;
  else if (!synth) help.textContent = '当前浏览器不支持朗读，请换用 Safari、Chrome 或 Edge。词表与纸笔练习仍可使用。';
  else if (!available.length) help.textContent = `当前设备尚无${voiceSettings.accent==='en-US'?'美式':'英式'}英语角色，可稍后点试听重试，或在设备语音设置中添加对应英语语音。`;
  else if (voiceSettings.voiceId && !preferred) help.textContent = `上次的角色暂不可用，当前使用 ${available[0].name}。下方音标统一为英式标注。`;
  else help.textContent = '常用音色已排在前面，可点击试听；角色由当前设备提供，音标统一为英式标注。';
  updateVoiceLabels();
}
function updateVoiceLabels() {
  const label = voiceLabel();
  document.querySelectorAll('[data-voice-status]').forEach(element=>element.textContent=label);
}
function saveVoiceSettings() {
  voicePreferenceChosen = true;
  try { localStorage.setItem(voiceStorageKey,JSON.stringify(voiceSettings)); }
  catch { storageWarning(); }
}
function stopSpeech(keepReading=false) {
  clearTimeout(readingQueue?.timer);
  speechSerial += 1;
  if (synth) { try { synth.cancel(); } catch { /* Some embedded browsers expose an inactive speech service. */ } }
  currentSpeech = null;
  stopCurrentRecording?.();
  stopCurrentRecording=null;
  document.querySelectorAll('.is-speaking').forEach(e=>e.classList.remove('is-speaking'));
  document.querySelectorAll('.reading-current').forEach(e=>e.classList.remove('reading-current'));
  if (!keepReading) readingQueue=null;
  updateAutoReading();
}
function playbackError(text) {
  stopSpeech();
  speechNotice(text);
}
async function prepareUnitRecording() {
  const practiceClip = round&&textbookClips[round.ids[round.index]];
  const unit = textbookUnits[practiceClip?.unit ?? unitId];
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  const wanted = audioSource==='textbook' && AudioEngine && !navigator.connection?.saveData ? unit : undefined;
  if (wanted?.unit===unitRecording?.unit) return;
  unitRecording?.controller.abort();
  unitRecording = null;
  if (!wanted) { updateVoiceLabels(); return; }

  const controller = new AbortController();
  const recording = {unit:wanted.unit, state:'loading', controller};
  unitRecording = recording;
  updateVoiceLabels();
  try {
    audioContext ||= new AudioEngine();
    const response = await fetch(wanted.src,{signal:controller.signal,priority:'low'});
    if (!response.ok) throw new Error('HTTP '+response.status);
    const bytes = await response.arrayBuffer();
    if (controller.signal.aborted) return;
    recording.buffer = await audioContext.decodeAudioData(bytes);
    recording.state = 'ready';
  } catch {
    recording.state = 'failed';
  }
  if (unitRecording===recording) updateVoiceLabels();
}
function playUnitSegment(clip, ended, fallback) {
  const buffer = unitRecording?.unit===clip.unit && unitRecording.buffer;
  if (!buffer || !(clip.start>=0 && clip.end>clip.start && clip.end<=buffer.duration)) return false;
  if (audioContext.state!=='running' && navigator.userActivation?.isActive===false) return false;
  const node = audioContext.createBufferSource();
  node.buffer = buffer;
  node.connect(audioContext.destination);
  node.onended = ()=>{ node.disconnect(); ended(); };
  try { node.start(0,clip.start,clip.end-clip.start); }
  catch { node.disconnect(); return false; }
  const stop = ()=>{ node.onended=null; node.stop(); node.disconnect(); };
  stopCurrentRecording = stop;
  if (audioContext.state!=='running') {
    const failed = ()=>{
      if (stopCurrentRecording!==stop) return;
      stop();
      fallback();
    };
    try { audioContext.resume().catch(failed); }
    catch { failed(); }
  }
  return true;
}
function playRecording(clip, button, onEnd) {
  const token=speechSerial;
  button.classList.add('is-speaking');
  const ended=()=>{
    if (token!==speechSerial) return;
    button.classList.remove('is-speaking');
    stopCurrentRecording=null;
    onEnd?.();
  };
  const fail=()=>{
    if (token!==speechSerial) return;
    playbackError('教材原声暂时无法播放，请检查网络后重试，或切换为设备朗读。');
  };
  const playClip=()=>{
    if (!('Audio' in window)) { fail(); return; }
    const audio=readingQueue?(readingQueue.audio ||= new Audio()):new Audio(clip.src);
    if (readingQueue) audio.src=clip.src;
    stopCurrentRecording=()=>audio.pause();
    audio.onended=ended;
    audio.onerror=fail;
    try { const playing=audio.play(); if (playing?.catch) playing.catch(fail); }
    catch { fail(); }
  };
  if (!playUnitSegment(clip,ended,playClip)) playClip();
}
function speak(text, button, entryId, onEnd, deviceOnly=false) {
  stopSpeech(Boolean(onEnd));
  if (readingQueue) button.closest('.word-card,.memory-entry')?.classList.add('reading-current');
  speechNotice('');
  if (!deviceOnly && audioSource==='textbook' && textbookClips[entryId]) {
    playRecording(textbookClips[entryId],button,onEnd);
    return;
  }
  if (!deviceOnly && audioSource==='textbook') speechNotice('这条词汇暂未提供教材原声，本次使用设备朗读。');
  if (!synth || !('SpeechSynthesisUtterance' in window)) {
    playbackError('当前浏览器不支持朗读。请用 Safari、Chrome 或 Edge 打开；仍可展开答案进行读写练习。');
    return;
  }
  updateVoiceStatus();
  const voice = chooseVoice(voices,voiceSettings.accent,voiceSettings.voiceId);
  if (!voice) {
    playbackError(`尚未找到${voiceSettings.accent==='en-US'?'美式':'英式'}英语角色。请换一种口音，或在设备语音设置中添加对应英语语音后重试。`);
    return;
  }
  const token = speechSerial;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = voice;
  utterance.lang = voice.lang;
  utterance.rate = .82;
  currentSpeech = utterance;
  button.classList.add('is-speaking');
  utterance.onend = () => {
    if (token !== speechSerial) return;
    button.classList.remove('is-speaking');
    currentSpeech = null;
    onEnd?.();
  };
  utterance.onerror = event => {
    if (token !== speechSerial) return;
    if (['canceled','interrupted'].includes(event.error)) { if (readingQueue) stopSpeech(); return; }
    playbackError('这次没有播放成功。请检查设备音量后再点一次；也可以换用浏览器打开。');
  };
  try { synth.speak(utterance); }
  catch {
    playbackError('这次没有播放成功，请检查设备音量，或换用浏览器再试。');
  }
}
function updateAutoReading() {
  root.querySelectorAll('[data-action="read-group"],[data-action="read-group-examples"]').forEach(button=>{
    const withExamples=button.dataset.action==='read-group-examples';
    const active=readingQueue?.groupId===button.dataset.group&&readingQueue.withExamples===withExamples;
    button.textContent=active?(readingQueue.paused?'继续朗读':'暂停朗读'):(withExamples?'朗读单词＋例句':'朗读单词');
    button.setAttribute('aria-pressed',String(active&&!readingQueue.paused));
  });
  const button=root.querySelector('[data-action="auto-read"]');
  if (!button) return;
  button.textContent=readingQueue?(readingQueue.paused?'继续朗读':'暂停朗读'):'自动朗读';
  button.setAttribute('aria-pressed',String(Boolean(readingQueue&&!readingQueue.paused)));
  root.querySelector('[data-action="stop-reading"]').hidden=!readingQueue;
  root.querySelector('#auto-reading-status').textContent=readingQueue?`${readingQueue.paused?'已暂停':'正在朗读'} · 第 ${readingQueue.index+1} / ${readingQueue.ids.length} 条${readingQueue.paused?'，继续时从当前词开始':''}`:'按当前列表顺序逐条朗读，读完自动结束。';
}
function readQueuedEntry() {
  const queue=readingQueue;
  if (!queue||queue.paused) return;
  if (queue.index>=queue.ids.length) {
    const total=queue.ids.length;
    stopSpeech();
    const status=root.querySelector('#auto-reading-status');
    if (status) status.textContent=`已读完 ${total} 条词汇。`;
    announce('当前列表已全部朗读完成。');
    return;
  }
  const entry=byId.get(queue.ids[queue.index]);
  const button=root.querySelector(queue.groupId?`[data-group="${queue.groupId}"] .memory-word-button[data-id="${entry.id}"]`:`.word-button[data-id="${entry.id}"]`);
  if (!button) { stopSpeech(); return; }
  if (!queue.groupId) button.closest('.word-card').scrollIntoView({block:'center'});
  const examplePhase=queue.phase==='example';
  const speakingButton=examplePhase?button.closest('.memory-entry').querySelector('[data-action="speak-example"]')||button:button;
  let completed=false;
  speak(examplePhase?examples[entry.id][0]:entry.speak,speakingButton,entry.id,()=>{
    if (completed||readingQueue!==queue||queue.paused) return;
    completed=true;
    if (!queue.withExamples) { queue.index++; readQueuedEntry(); return; }
    queue.phase=examplePhase?'word':'example';
    if (examplePhase) queue.index++;
    const token=speechSerial;
    queue.timer=setTimeout(()=>{
      if (readingQueue!==queue||queue.paused||token!==speechSerial) return;
      queue.timer=null;
      readQueuedEntry();
    },examplePhase?2000:1500);
  },examplePhase);
}
function toggleAutoReading(groupId='',withExamples=false) {
  if (readingQueue&&(readingQueue.groupId!==groupId||readingQueue.withExamples!==withExamples)) stopSpeech();
  if (readingQueue&&!readingQueue.paused) {
    readingQueue.paused=true;
    stopSpeech(true);
    announce('自动朗读已暂停。');
    return;
  }
  if (!readingQueue) {
    const ids=groupId?[...root.querySelectorAll(`[data-group="${groupId}"] .memory-entry:not([hidden])`)].map(row=>row.dataset.id):currentEntries().map(entry=>entry.id);
    if (!ids.length) return;
    readingQueue={ids,index:0,paused:false,groupId,phase:'word',withExamples};
  }
  readingQueue.paused=false;
  readQueuedEntry();
}
function setReadingSettings(expanded,save=true) {
  readingSettingsExpanded=expanded;
  if (save) {
    try { localStorage.setItem(settingsStorageKey,String(expanded)); }
    catch { storageWarning(); }
  }
  const toggle=document.querySelector('#reading-settings-toggle');
  toggle.setAttribute('aria-expanded',String(expanded));
  toggle.setAttribute('aria-label',`${expanded?'收起':'展开'}朗读设置`);
  toggle.title=`${expanded?'收起':'展开'}朗读设置`;
  document.querySelector('.reading-settings').classList.toggle('is-collapsed',!expanded);
  const hero=root.querySelector('.hero');
  if (hero) hero.hidden=!expanded;
}
document.querySelector('#reading-settings-toggle').addEventListener('click',event=>{
  setReadingSettings(event.currentTarget.getAttribute('aria-expanded')!=='true');
});
document.querySelector('#source-select').addEventListener('change',event=>{
  stopSpeech(); speechNotice('');
  audioSource=event.target.value==='system'?'system':'textbook';
  try { localStorage.setItem(sourceStorageKey,audioSource); }
  catch { storageWarning(); }
  updateVoiceStatus();
  prepareUnitRecording();
  announce(audioSource==='textbook'?`已切换为教材原声。${doubleReading?'每条读两遍。':''}`:'已切换为设备朗读。');
});
document.querySelector('#accent-select').addEventListener('change',event=>{
  stopSpeech(); speechNotice('');
  voiceSettings = {accent:event.target.value,voiceId:''};
  saveVoiceSettings(); updateVoiceStatus();
  announce(`已切换到${voiceSettings.accent==='en-US'?'美式':'英式'}英语。`);
});
document.querySelector('#voice-select').addEventListener('change',event=>{
  stopSpeech(); speechNotice('');
  voiceSettings.voiceId = event.target.value;
  saveVoiceSettings(); updateVoiceStatus();
  announce('朗读角色已更新。');
});
document.querySelector('#voice-preview').addEventListener('click',event=>{
  if (audioSource==='textbook') {
    const sample=entries.find(entry=>entry.unit===unitId&&textbookClips[entry.id])||entries.find(entry=>textbookClips[entry.id]);
    if (sample) speak(sample.speak,event.currentTarget,sample.id);
    else speechNotice('这册暂时没有可试听的教材录音。');
  } else speak("Hello! Let's learn English.",event.currentTarget);
});
if (synth) synth.addEventListener('voiceschanged',updateVoiceStatus);
window.addEventListener('pagehide',()=>stopSpeech());

const notebookArt = `<svg class="hero-art" viewBox="0 0 250 185" fill="none" aria-hidden="true">
  <ellipse cx="136" cy="164" rx="92" ry="10" fill="#ccd9bd" opacity=".55"/>
  <circle cx="141" cy="85" r="76" fill="#e0e9d4"/>
  <g transform="rotate(9 133 90)"><rect x="70" y="19" width="127" height="143" rx="9" fill="#73906b"/>
  <rect x="66" y="14" width="127" height="143" rx="9" fill="#fffdf5" stroke="#c5d2b7"/>
  <path d="M88 14v143" stroke="#efc4b0"/>
  <path d="M99 72h76M99 91h76M99 110h76M99 129h76" stroke="#dce6d0"/>
  <path d="M77 27v8m0 5v8m0 5v8m0 5v8m0 5v8m0 5v8m0 5v8m0 5v8m0 5v8" stroke="#93a37f" stroke-width="3" stroke-linecap="round"/>
  <text x="106" y="56" fill="#49663b" font-family="Georgia,serif" font-size="24" font-style="italic">Hello!</text>
  <path d="m142 121 6 6 11-14" stroke="#789455" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></g>
  <g transform="rotate(27 192 103)"><path d="M185 39h14v113l-7 15-7-15V39Z" fill="#edb15e" stroke="#c78a42"/>
  <path d="M185 39a7 7 0 0 1 14 0v12h-14V39Z" fill="#d39a87" stroke="#b88170"/>
  <path d="M185 51h14v8h-14z" fill="#e5d5b3"/>
  <path d="M192 59v91" stroke="#f6d394" stroke-width="4"/>
  <path d="m185 152 7 15 7-15" fill="#f4dfba"/>
  <path d="m189 160 3 7 3-7" fill="#506044"/></g>
  <path d="m47 48 3 6 6 1-4 4 1 6-6-3-5 3 1-6-4-4 6-1 2-6Z" fill="#b5c994"/>
  <path d="m215 20 2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z" fill="#a6bd84"/>
</svg>`;

function renderNav() {
  const memorySelected=mode==='memory'||(mode==='practice'&&practiceReturnMode==='memory');
  document.querySelector('#units').innerHTML = units.map(unit=>`<button class="unit-button" data-unit="${unit.id}" aria-current="${!memorySelected&&unit.id===unitId}" aria-label="${unit.id?`Unit ${unit.id}，`:''}${unit.title}"><span class="unit-number">${unit.id || '词'}</span><span class="unit-name">${unit.title}<small>${unit.id?`Unit ${unit.id} · `:''}${unit.subtitle}</small></span><span class="unit-arrow">${icon('chevron',13)}</span></button>`).join('')+`<button class="unit-button memory-nav" data-action="memory" aria-current="${memorySelected}"><span class="unit-number">${icon('repeat',18)}</span><span class="unit-name">串词速记<small>全册词汇 · 联想记忆</small></span><span class="unit-arrow">${icon('chevron',13)}</span></button>`;
  document.querySelector('#breadcrumb').textContent = `${book.label} / ${memorySelected?'串词速记':unitId?`Unit ${unitId}`:'专有名词'}`;
}
function currentEntries() { return entries.filter(e=>e.unit===unitId && (filter!=='again'||progress.again.includes(e.id))); }
function modeSwitch() {
  return `<div class="mode-switch" aria-label="练习方式"><button data-action="study" aria-pressed="${mode==='study'}">${icon('book',15)}词表对照</button><button data-action="practice" aria-haspopup="dialog">${icon('pencil',15)}纸笔听写</button></div>`;
}
function studyView() {
  const unit = units.find(u=>u.id===unitId);
  const all = entries.filter(e=>e.unit===unitId);
  const shown = currentEntries();
  const reviewCount = all.filter(e=>progress.again.includes(e.id)).length;
  return `<section class="hero" aria-labelledby="welcome-title"${readingSettingsExpanded?'':' hidden'}><div class="hero-copy"><div class="hero-kicker">${book.label} · 纸笔记忆小练习</div><h1 id="welcome-title">听一听，<br class="mobile-break">写一写。</h1><p>点击单词，跟着读一遍。<br>再拿起笔，把记住的写下来。</p></div>${notebookArt}</section>
  <section aria-labelledby="unit-title"><div class="section-top"><div class="section-heading"><h2 id="unit-title">${unit.id?`Unit ${unit.id}`:'专有名词'}</h2><span class="count-tag">${all.length} 条词汇</span></div>${modeSwitch()}</div>
  <div class="toolbar"><div class="filter-buttons"><button class="filter-button" data-action="all" aria-pressed="${filter==='all'}">全部词汇</button><button class="filter-button" data-action="again" aria-pressed="${filter==='again'}">${icon('star',14)}再练词<span class="filter-count">${reviewCount}</span></button><button class="filter-button print-entry-button" data-action="open-print">打印词表</button></div><div class="toolbar-right"><button class="hide-button" data-action="conceal" aria-pressed="${concealed}">${icon(concealed?'eye':'hide',15)}${concealed?'显示英文':'遮住英文'}</button><span class="voice-status"><span class="voice-dot${audioSource==='system'&&!synth?' unavailable':''}"></span><span data-voice-status>${voiceLabel()}</span></span>${shown.length?`<div class="auto-reading-controls" aria-label="单词自动朗读"><button class="secondary-button" data-action="auto-read" aria-pressed="false">自动朗读</button><button class="secondary-button" data-action="stop-reading" hidden>结束朗读</button></div>`:''}</div></div>
  ${shown.length?'<p id="auto-reading-status" class="sr-only" role="status">按当前列表顺序逐条朗读，读完自动结束。</p>':''}
  ${phonicsLegend()}
  ${shown.length?`<div class="word-grid">${shown.map(entry=>wordCard(entry,all.indexOf(entry)+1)).join('')}</div>`:`<div class="empty-state">${icon('star',36)}<h3>这一单元还没有再练词</h3><p>遇到不熟的单词，点一下卡片右上角的星星，<br>下次就能在这里集中练习。</p><button class="secondary-button" data-action="all">回到全部词汇</button></div>`}
  <p class="study-tip">${icon('info',14)}<span>点击英文或小喇叭听发音；点星星收进再练词。短语、句子也可以跟读。</span></p>
  ${shown.length?`<div class="start-strip"><div class="strip-text"><strong>准备好了吗？试着默写一轮。</strong><p>可选一课或多课，所选词条在一轮内完成。</p></div><button class="primary-button" data-action="practice" aria-haspopup="dialog">${icon('pencil',16)}听写设置${icon('arrow',16)}</button></div>`:''}</section>`;
}
const printDialog=document.querySelector('#print-dialog');
const printSheet=document.querySelector('#print-sheet');
const printDictation=document.querySelector('#print-dictation');
const printCustom=document.querySelector('#print-custom');
const printSettings=document.querySelector('#print-custom-settings');
const printPageSettings=document.querySelector('#print-page-settings');
const printEnglishFont=document.querySelector('#worksheet-english-font');
const printFontSize=document.querySelector('#worksheet-font-size');
const printPreview=document.querySelector('#print-preview');
const printPreviewButton=printDialog.querySelector('[data-print-action="preview"]');
let previewIndex=0;
const DICTATION_PAGE_SIZE=50;
const printFill=document.querySelector('#print-fill');
const printIpaFill=document.querySelector('#print-ipa-fill');
let printUnits=new Set(), printIds=new Set();
let printPreset;
const worksheetTitle=document.querySelector('#worksheet-title');
const worksheetContent=document.querySelector('#worksheet-content');
const worksheetIpa=document.querySelector('#worksheet-ipa');
function resetPrintSelection() {
  printUnits=new Set([unitId]);
  printIds=new Set(currentEntries().map(entry=>entry.id));
}
function selectedPrintEntries() {
  const pool=printPreset?[...printIds].map(id=>byId.get(id)):entries;
  return pool.filter(entry=>printUnits.has(entry.unit)&&printIds.has(entry.id));
}
function optionalPrintValue(input) {
  if (input.validity.badInput) return NaN;
  return input.value === '' ? null : input.valueAsNumber;
}
function updateWidthInputs() {
  const columns=document.querySelector('#worksheet-columns').valueAsNumber;
  if (!Number.isInteger(columns)||columns<1||columns>6) return;
  const controls=document.querySelector('#worksheet-widths');
  while (controls.children.length>columns) controls.lastElementChild.remove();
  for (let index=controls.children.length;index<columns;index++) {
    const label=document.createElement('label');
    label.innerHTML=`第 ${index+1} 列宽（毫米）<input type="number" min="18" max="186" step="0.1" placeholder="自动分配">`;
    controls.append(label);
  }
}
function selectedPrintLayout(selected) {
  const title=worksheetTitle.value.trim();
  if (printCustom.checked) return printTableLayout(selected,{
    rows:document.querySelector('#worksheet-rows').valueAsNumber,
    columns:document.querySelector('#worksheet-columns').valueAsNumber,
    rowHeight:optionalPrintValue(document.querySelector('#worksheet-height')),
    widths:[...document.querySelectorAll('#worksheet-widths input')].map(optionalPrintValue),
    style:document.querySelector('#worksheet-style').value,
    content:worksheetContent.value,
    ipa:worksheetIpa.checked,
    numbered:document.querySelector('#worksheet-numbered').checked,
    alignment:document.querySelector('#worksheet-alignment').value,
    fontSize:printFontSize.valueAsNumber,
    title,
  });
  if (!selected.length) return {pages:[]};
  const pages=[];
  for (let offset=0;offset<selected.length;offset+=DICTATION_PAGE_SIZE) {
    pages.push(selected.slice(offset,offset+DICTATION_PAGE_SIZE));
  }
  return {pages,title,borders:document.querySelector('#worksheet-dictation-border').checked};
}
function worksheetCellEdges(index,columns) {
  return `${index%columns===0?' worksheet-first-column':''}${index<columns?' worksheet-first-row':''}`;
}
function worksheetPage(layout,page,pageIndex) {
  const title=layout.title?`<h2 class="worksheet-page-title">${esc(layout.title)}</h2>`:'';
  const number=layout.pages.length>1?`<footer class="worksheet-page-number">第 ${pageIndex+1} 页／共 ${layout.pages.length} 页</footer>`:'';
  const titleClass=title?' worksheet-titled':'';
  if (printDictation.checked) {
    const rows=Math.ceil(page.length/2);
    const start=pageIndex*DICTATION_PAGE_SIZE;
    const cells=Array.from({length:rows},(_,row)=>[row,row+rows].flatMap((index,group)=>{
      const entry=page[index];
      const prompt=`<div class="worksheet-cell${worksheetCellEdges(row*4+group*2,4)}">${entry?
        `<p class="print-dictation-prompt">${start+index+1}. ${esc(entry.meaning)}</p>`:''}</div>`;
      const answer=`<div class="worksheet-cell${worksheetCellEdges(row*4+group*2+1,4)}" aria-hidden="true"></div>`;
      return [prompt,answer];
    }));
    return `<section class="print-dictation-page${titleClass}${layout.borders?' worksheet-table':''}" style="--rows:${rows}">
      ${title}${cells.flat().join('')}${number}
    </section>`;
  }
  const widths=layout.widths.map(width=>`calc(${width} * var(--print-mm))`).join(' ');
  const guides=layout.style==='four-lines'?'<i></i>'.repeat(4):layout.style==='ruled'?'<i></i>':'';
  const fillGrid=layout.style==='table'||layout.style==='four-lines';
  const cells=fillGrid?Array.from({length:layout.rows*layout.columns},(_,index)=>page[index]):page;
  const firstEntry=pageIndex*layout.rows*layout.columns+1;
  const alignmentClass=layout.style==='table'?` worksheet-align-${layout.alignment}`:'';
  return `<section class="print-custom-page worksheet-${layout.style}${titleClass}${alignmentClass}" style="--widths:${widths};--rows:${layout.rows};--row-height:${layout.rowHeight};--worksheet-font-size:${layout.fontSize}">
    ${title}${cells.map((entry,index)=>`<div class="worksheet-cell${worksheetCellEdges(index,layout.columns)}">
      ${entry?`<div class="worksheet-prompt${layout.numbered?' worksheet-prompt-numbered':''}">
        ${layout.numbered?`<span class="worksheet-entry-number">${firstEntry+index}.</span>`:''}
        <div>
          ${layout.content!=='english'?`<div>${esc(entry.meaning)}</div>`:''}
          ${layout.content!=='chinese'?`<div class="worksheet-word" lang="en">${esc(entry.word)}</div>`:''}
          ${layout.ipa?`<div class="worksheet-phonetic">/${esc(entry.ipa)}/</div>`:''}
        </div>
      </div>`:''}${guides?`<div class="worksheet-lines" aria-hidden="true">${guides}</div>`:''}
    </div>`).join('')}${number}
  </section>`;
}
function updatePrintPreview(layout) {
  if (printPreview.hidden) return;
  const pages=layout.pages??[];
  previewIndex=Math.min(previewIndex,Math.max(0,pages.length-1));
  document.querySelector('#print-preview-count').textContent=pages.length?`第 ${previewIndex+1} / ${pages.length} 页`:'暂无预览';
  document.querySelector('[data-print-action="preview-prev"]').disabled=previewIndex===0;
  document.querySelector('[data-print-action="preview-next"]').disabled=previewIndex+1>=pages.length;
  document.querySelector('#print-preview-page').innerHTML=pages.length?worksheetPage(layout,pages[previewIndex],previewIndex):'';
}
function setPrintPreview(visible) {
  printPreview.hidden=!visible;
  printPreviewButton.setAttribute('aria-expanded',String(visible));
  printPreviewButton.textContent=visible?'收起预览':'预览';
  if (visible) {
    updatePrintPreview(selectedPrintLayout(selectedPrintEntries()));
    document.querySelector('#print-preview-title').focus();
  } else document.querySelector('#print-preview-page').replaceChildren();
}
function worksheetFitError(layout) {
  if (!printCustom.checked || !layout.pages?.length) return '';
  printSheet.innerHTML=layout.pages.map((page,index)=>worksheetPage(layout,page,index)).join('');
  printSheet.classList.add('is-measuring');
  const overflow=[...printSheet.querySelectorAll('.worksheet-cell')].some(cell=>
    cell.scrollHeight>cell.clientHeight+1);
  printSheet.classList.remove('is-measuring');
  return overflow?'部分词条一行放不下。可以增大行高或列宽，或减少每页行列数。':'';
}
function updatePrintCount() {
  printDialog.dataset.printFont=printSheet.dataset.printFont=printEnglishFont.value;
  const tableStyle=document.querySelector('#worksheet-style').value==='table';
  document.querySelector('#worksheet-alignment-option').hidden=!tableStyle;
  document.querySelector('#worksheet-font-size-option').hidden=!printCustom.checked||!tableStyle;
  const selected=selectedPrintEntries();
  const useLayout=printCustom.checked||printDictation.checked;
  const layout=useLayout?selectedPrintLayout(selected):{};
  const status=document.querySelector('#print-layout-error');
  const error=layout.error||worksheetFitError(layout);
  document.querySelector('#print-count').textContent=`已选 ${selected.length} 条词汇`;
  document.querySelector('#print-submit').disabled=!selected.length||Boolean(error);
  printPreviewButton.hidden=!useLayout;
  printPreviewButton.disabled=printPreview.hidden&&(!selected.length||Boolean(layout.error));
  document.querySelector('#print-color-tip').hidden=useLayout;
  status.hidden=!error;
  status.textContent=error;
  if (!useLayout) setPrintPreview(false);
  updatePrintPreview(layout);
}
function renderPrintChoices() {
  const chineseOnly=printDictation.checked||(printCustom.checked&&worksheetContent.value==='chinese');
  printEnglishFont.options[0].textContent=printCustom.checked?'Helvetica（默认）':'Avenir Next（默认）';
  document.querySelector('#worksheet-english-font-options').hidden=printDictation.checked;
  const layoutMode=printDictation.checked||printCustom.checked;
  printSettings.hidden=!printCustom.checked;
  printPageSettings.hidden=!layoutMode;
  document.querySelector('#worksheet-dictation-border-option').hidden=!printDictation.checked;
  if (printCustom.checked) updateWidthInputs();
  const fill=printFill.checked,ipaFill=printIpaFill.checked;
  printFill.disabled=printIpaFill.disabled=layoutMode;
  document.querySelector('#print-choices').innerHTML=units.filter(unit=>printUnits.has(unit.id)).map(unit=>`
    <fieldset class="print-word-group"><legend>${unit.id?`Unit ${unit.id} · `:''}${esc(unit.title)}</legend><div class="print-word-options">${entries.filter(entry=>entry.unit===unit.id).map(entry=>`
    <label class="print-word-choice"><input type="checkbox" data-print-word="${entry.id}"${printIds.has(entry.id)?' checked':''}><span>${chineseOnly?'':`<span class="print-choice-word" lang="en">${coloredWord(entry.word,fill)}</span>${ipaFill?`<span class="print-choice-ipa" lang="en">/${esc(worksheetIPA(entry.ipa,true))}/</span>`:''}`}<span class="print-choice-meaning">${esc(entry.meaning)}</span></span></label>`).join('')}</div></fieldset>`).join('')||'<p class="print-empty">请先勾选需要打印的单元。</p>';
  updatePrintCount();
}
function openPrintDialog(orderedIds) {
  stopSpeech();
  setPrintPreview(false);
  previewIndex=0;
  resetPrintSelection();
  if (orderedIds) {
    printPreset={
      mode:printDialog.querySelector('[name="print-mode"]:checked'),
      title:worksheetTitle.value,
      content:worksheetContent.value,
      ipa:worksheetIpa.checked,
    };
    printIds=new Set(orderedIds);
    printUnits=new Set(orderedIds.map(id=>byId.get(id).unit));
    printCustom.checked=true;
    worksheetTitle.value=`${book.label}英语听写`;
    worksheetContent.value='chinese';
    worksheetIpa.checked=false;
  }
  document.querySelector('#print-units').innerHTML=units.map(unit=>`<label><input type="checkbox" data-print-unit="${unit.id}"${printUnits.has(unit.id)?' checked':''}>${unit.id?`Unit ${unit.id} · `:''}${esc(unit.title)}</label>`).join('');
  renderPrintChoices();
  printDialog.showModal();
}
printDialog.addEventListener('close',()=>{
  if (!printPreset) return;
  printPreset.mode.checked=true;
  worksheetTitle.value=printPreset.title;
  worksheetContent.value=printPreset.content;
  worksheetIpa.checked=printPreset.ipa;
  printPreset=null;
});
function buildPrintSheet() {
  const selected=selectedPrintEntries();
  if (printDictation.checked||printCustom.checked) {
    const layout=selectedPrintLayout(selected);
    printSheet.innerHTML=layout.pages?.map((page,index)=>worksheetPage(layout,page,index)).join('')??'';
    return;
  }
  const fill=printFill.checked,ipaFill=printIpaFill.checked;
  const title=fill?(ipaFill?'单词＋音标填空':'单词填空'):(ipaFill?'音标填空':'彩色词表');
  printSheet.innerHTML=`<header class="print-sheet-heading"><h1>${book.label}英语 · ${title}</h1><p>共 ${selected.length} 条 · 姓名：____________　日期：____________</p><p class="print-color-key"><span class="ph-vowel">元音</span>　<span class="ph-group">字母组合</span>　<span class="ph-silent">不单独发音</span>${fill?'　· 补全单词字母':''}${ipaFill?'　· 补全音标中的元音部分':''}</p></header>`+
    units.filter(unit=>selected.some(entry=>entry.unit===unit.id)).map(unit=>`<section class="print-unit"><h2>${unit.id?`Unit ${unit.id} · `:''}${esc(unit.title)}</h2><div class="print-grid">${selected.filter(entry=>entry.unit===unit.id).map((entry,index)=>`<article class="print-entry" data-id="${entry.id}"><div class="print-word-row"><span class="print-number">${String(index+1).padStart(2,'0')}</span><span class="print-word" lang="en">${coloredWord(entry.word,fill)}</span></div>${fill&&!ipaFill?'':`<p class="print-ipa${ipaFill?' is-fill':''}" lang="en">/${esc(worksheetIPA(entry.ipa,ipaFill))}/</p>`}<p class="print-meaning">${esc(entry.meaning)}</p></article>`).join('')}</div></section>`).join('');
}
printDialog.addEventListener('change',event=>{
  const input=event.target;
  if (input.matches('[data-print-unit]')) {
    const id=Number(input.dataset.printUnit);
    if (input.checked) printUnits.add(id); else printUnits.delete(id);
    entries.filter(entry=>entry.unit===id).forEach(entry=>{
      if (input.checked) printIds.add(entry.id); else printIds.delete(entry.id);
    });
    renderPrintChoices();
  } else if (input.matches('[data-print-word]')) {
    if (input.checked) printIds.add(input.dataset.printWord); else printIds.delete(input.dataset.printWord);
    updatePrintCount();
  } else if (input===printFill||input===printIpaFill||input.name==='print-mode') renderPrintChoices();
});
printPageSettings.addEventListener('input',updatePrintCount);
printEnglishFont.addEventListener('change',updatePrintCount);
printFontSize.addEventListener('input',updatePrintCount);
document.fonts?.addEventListener('loadingdone',()=>{
  if (printDialog.open&&printEnglishFont.value==='didact') updatePrintCount();
});
printSettings.addEventListener('input',event=>{
  if (event.target.id==='worksheet-columns') updateWidthInputs();
  if (event.target.id==='worksheet-content') renderPrintChoices();
  else updatePrintCount();
});
printDialog.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if (!button) return;
  const action=button.dataset.printAction;
  if (action==='close') { printDialog.close(); return; }
  if (action==='preview') { setPrintPreview(printPreview.hidden); updatePrintCount(); return; }
  if (action==='preview-prev'||action==='preview-next') {
    previewIndex+=action==='preview-prev'?-1:1;
    updatePrintPreview(selectedPrintLayout(selectedPrintEntries()));
    return;
  }
  if (action==='select-book') {
    printUnits=new Set(units.map(unit=>unit.id));
    printIds=new Set(validIds);
    printDialog.querySelectorAll('[data-print-unit]').forEach(input=>{input.checked=true;});
    renderPrintChoices();
  } else if (action==='select-all'||action==='clear-all') {
    printIds=new Set(action==='select-all'?entries.filter(entry=>printUnits.has(entry.unit)).map(entry=>entry.id):[]);
    renderPrintChoices();
  } else if (button.id==='print-submit'&&!button.disabled) {
    buildPrintSheet();
    window.print();
  }
});
window.addEventListener('beforeprint',()=>{
  stopSpeech();
  if (!printDialog.open) resetPrintSelection();
  buildPrintSheet();
});

const dictationDialog=document.querySelector('#dictation-dialog');
const dictationUnits=document.querySelector('#dictation-units');
const dictationOrder=document.querySelector('#dictation-order');
const dictationLimit=document.querySelector('#dictation-limit');
const dictationMarked=document.querySelector('#dictation-marked');
const dictationType=document.querySelector('#dictation-type');
const dictationSound=document.querySelector('#dictation-sound');
const dictationChoices=document.querySelector('#dictation-choices');
const dictationExcluded=new Set();
let dictationPool=[], dictationIds=[];

function updateDictationCount() {
  const limit=optionalPrintValue(dictationLimit);
  const invalid=limit!==null&&(!Number.isSafeInteger(limit)||limit<1);
  dictationIds=selectDictationIds(dictationPool,{
    excluded:dictationExcluded, limit, random:dictationOrder.value==='random'?Math.random:undefined,
  });
  const checked=dictationPool.filter(entry=>!dictationExcluded.has(entry.id)).length;
  document.querySelector('#dictation-word-count').textContent=`已勾 ${checked} / ${dictationPool.length}`;
  document.querySelector('#dictation-count').textContent=invalid?'请输入大于 0 的整数，或留空选全部。':
    !dictationPool.length?'当前设置没有可用词条。':`本次听写 ${dictationIds.length} 条`;
  for (const action of ['start','print']) {
    dictationDialog.querySelector(`[data-dictation-action="${action}"]`).disabled=!dictationIds.length;
  }
}
function renderDictationWords() {
  const selectedUnits=new Set([...dictationUnits.querySelectorAll('input:checked')].map(input=>Number(input.value)));
  dictationPool=dictationCandidates(entries,{
    units:selectedUnits,
    marked:dictationMarked.checked?new Set(progress.again):null,
    type:dictationType.value,
    sound:dictationSound.value,
  });
  dictationChoices.innerHTML=units.map(unit=>{
    const choices=dictationPool.filter(entry=>entry.unit===unit.id);
    if (!choices.length) return '';
    const label=unit.id?`Unit ${unit.id} · ${unit.title}`:unit.title;
    return `<fieldset class="print-word-group"><legend>${esc(label)}</legend><div class="print-word-options">${choices.map(entry=>
      `<label class="print-word-choice"><input type="checkbox" data-dictation-word="${esc(entry.id)}"${dictationExcluded.has(entry.id)?'':' checked'}><span><span class="print-choice-word" lang="en">${esc(entry.word)}</span><span class="print-choice-meaning">${esc(entry.meaning)}</span></span></label>`
    ).join('')}</div></fieldset>`;
  }).join('')||'<p class="print-empty">请勾选课文，或调整出题筛选。</p>';
  updateDictationCount();
}
function openDictationDialog() {
  stopSpeech();
  speechNotice('');
  document.querySelector('#dictation-book').textContent=book.label;
  dictationUnits.innerHTML=units.map(unit=>`
    <label><input type="checkbox" value="${unit.id}"${unit.id===unitId?' checked':''}><span>${unit.id
      ?`Unit ${unit.id} <span class="dictation-unit-title">${esc(unit.title)}</span>` : esc(unit.title)}</span></label>`
  ).join('');
  dictationOrder.value='ordered';
  dictationLimit.value='';
  dictationMarked.checked=filter==='again';
  dictationType.value=dictationSound.value='all';
  dictationExcluded.clear();
  document.querySelector('#dictation-word-picker').open=false;
  dictationDialog.querySelector('.print-dialog-body').scrollTop=0;
  renderDictationWords();
  dictationDialog.showModal();
}
dictationLimit.addEventListener('input',updateDictationCount);
dictationDialog.addEventListener('change',({target})=>{
  if (target.matches('[data-dictation-word]')) {
    const id=target.dataset.dictationWord;
    if (target.checked) dictationExcluded.delete(id); else dictationExcluded.add(id);
    updateDictationCount();
  } else if (target===dictationOrder) updateDictationCount();
  else if (dictationUnits.contains(target)||[dictationMarked,dictationType,dictationSound].includes(target)) renderDictationWords();
});
dictationDialog.addEventListener('click',event=>{
  const button=event.target.closest('[data-dictation-action]');
  if (!button) return;
  const action=button.dataset.dictationAction;
  if (action==='close') { dictationDialog.close(); return; }
  if (action==='select-book'||action==='clear-units') {
    dictationUnits.querySelectorAll('input').forEach(input=>input.checked=action==='select-book');
    renderDictationWords();
  } else if (action==='select-words'||action==='clear-words') {
    dictationChoices.querySelectorAll('[data-dictation-word]').forEach(input=>{
      input.checked=action==='select-words';
      if (input.checked) dictationExcluded.delete(input.dataset.dictationWord);
      else dictationExcluded.add(input.dataset.dictationWord);
    });
    updateDictationCount();
  } else if (dictationIds.length && action==='print') openPrintDialog(dictationIds);
  else if (dictationIds.length && action==='start') {
    const lessonCount=new Set(dictationIds.map(id=>byId.get(id).unit)).size;
    const order=dictationOrder.value==='random'?'随机':'顺序';
    dictationDialog.close();
    beginPractice(dictationIds,`${lessonCount} 课 · ${dictationIds.length} 条 · ${order}听写`);
  }
});
function fitWordCards(force=false) {
  if (mode!=='study'||concealed) return;
  const grid=root.querySelector('.word-grid');
  if (!grid) return;
  const width=grid.clientWidth;
  if (force!==true&&grid===fittedWordGrid&&width===fittedWordWidth) return;
  fittedWordGrid=grid; fittedWordWidth=width;
  const cards=[...grid.querySelectorAll('.word-card')];
  for (const card of cards) {
    card.classList.remove('long-card','full-width-card');
    card.querySelector('.word-text').classList.remove('long');
  }
  for (const card of cards) {
    const text=card.querySelector('.word-text');
    const button=card.querySelector('.word-button');
    const icon=card.querySelector('.play-icon');
    const gap=parseFloat(getComputedStyle(button).columnGap);
    const fits=()=>text.scrollWidth<=button.clientWidth-icon.offsetWidth-gap+1;
    if (!fits()) { card.classList.add('long-card'); text.classList.add('long'); }
    if (!fits()) card.classList.add('full-width-card');
  }
}
window.addEventListener('resize',()=>fitWordCards());
document.fonts?.ready.then(()=>fitWordCards(true));
function wordCard(entry, number) {
  const flagged = progress.again.includes(entry.id);
  return `<article class="word-card${entry.word.length>12?' long-card':''}"><div class="card-top"><span class="entry-number">${String(number).padStart(2,'0')}${entry.type!=='word'?`<span class="type-tag">${entry.type==='phrase'?'短语':'句子'}</span>`:''}</span><button class="review-toggle" data-action="flag" data-id="${entry.id}" aria-pressed="${flagged}" aria-label="${flagged?'移出':'加入'}再练词，第 ${number} 条">${icon('star',17,flagged)}</button></div><button class="word-button" data-action="speak" data-id="${entry.id}" aria-label="${concealed?`朗读第 ${number} 条`:`朗读 ${esc(entry.word)}`}"><span class="word-text ${entry.word.length>12?'long':''}" lang="en">${concealed?'<span class="hidden-word" aria-hidden="true"></span>':coloredWord(entry.word)}</span><span class="play-icon">${icon('sound',16)}</span></button>${concealed?'<p class="ipa hidden-ipa">先在纸上写一写</p>':`<p class="ipa" lang="en">/${esc(entry.ipa)}/</p>`}<p class="meaning">${esc(entry.meaning)}</p>${entry.note&&!concealed?`<p class="entry-note">${esc(entry.note)}</p>`:''}</article>`;
}
function memoryView() {
  return `<section class="memory-hero"><div><div class="hero-kicker">全册词汇 · 串起来记</div><h1 id="memory-title" tabindex="-1">一串词，一起记。</h1><p>读一串，在纸上写一串，再遮住英文试着回忆。<br>记不住的点星星，稍后再练。</p></div><span class="memory-total">${entries.length}<small>条课本词汇</small></span></section>
    <div class="section-top memory-toolbar"><div class="section-heading"><h2>串词速记</h2></div><button class="hide-button" data-action="conceal" aria-pressed="${concealed}">${icon(concealed?'eye':'hide',15)}${concealed?'显示英文':'遮住英文'}</button></div>
    <div class="memory-tools"><label for="memory-search">找一个词<input id="memory-search" type="search" placeholder="输入英文或中文" value="${esc(memoryQuery)}" autocomplete="off"></label>${hasExamples?`<nav class="memory-jumps" aria-label="速记分组">${Object.entries(memoryKinds).map(([kind,label])=>`<a href="#memory-${kind}">${label}</a>`).join('')}</nav>`:''}</div>
    <p class="memory-guide">每次先选一小组：点读 → 遮词回忆 → 纸笔听写。${hasExamples?'同一个词也会出现在不同的联想中。短例句用设备朗读。“单词＋例句”会在单词后停 1.5 秒、例句后停 2 秒。':'按单元顺序分组，每组最多 6 条。'}</p>
    ${Object.entries(memoryKinds).map(([kind,label])=>`<section class="memory-section" id="memory-${kind}" aria-labelledby="memory-heading-${kind}"><div class="memory-section-heading"><h2 id="memory-heading-${kind}">${label}</h2><span>${memoryGroups.filter(group=>group.kind===kind).length} 组</span></div><div class="memory-grid">${memoryGroups.filter(group=>group.kind===kind).map(group=>`<article class="memory-group" data-group="${group.id}"><div class="memory-group-header"><h3>${esc(group.title)}</h3><div class="memory-group-actions"><span>${group.ids.length} 条</span><button class="group-read-button" data-action="read-group" data-group="${group.id}" aria-pressed="false">朗读单词</button>${hasExamples?`<button class="group-read-button" data-action="read-group-examples" data-group="${group.id}" aria-pressed="false">朗读单词＋例句</button>`: ''}</div></div>${concealed||!group.tip?'':`<p class="memory-tip">${esc(group.tip)}</p>`}<div class="memory-entries">${group.ids.map(id=>memoryEntry(byId.get(id))).join('')}</div>${group.recall?`<p class="memory-recall">${esc(group.recall)}</p>`: ''}<button class="secondary-button" data-action="practice-group" data-group="${group.id}">${icon('pencil',15)}练这一组</button></article>`).join('')}</div></section>`).join('')}
    <div id="memory-empty" class="empty-state" hidden><h3>没有找到这个词</h3><p>换一个词，或清空搜索看看全部分组。</p></div>`;
}
function memoryEntry(entry) {
  const flagged=progress.again.includes(entry.id);
  const example=examples[entry.id];
  return `<div class="memory-entry" data-id="${entry.id}"><div><button class="memory-word-button" data-action="speak" data-id="${entry.id}" aria-label="${concealed?'听这一条词汇':`朗读 ${esc(entry.word)}`}"><span class="memory-word-text" lang="en">${concealed?'<span class="hidden-word" aria-hidden="true"></span>':coloredWord(entry.word)}</span>${icon('sound',15)}</button>${concealed?'':`<p class="memory-ipa" lang="en">/${esc(entry.ipa)}/</p>`}<div class="memory-entry-meta"><p class="memory-meaning">${esc(entry.meaning)}</p><button class="review-toggle" data-action="flag" data-id="${entry.id}" aria-pressed="${flagged}" aria-label="${flagged?'移出':'加入'}再练词，${esc(entry.meaning)}">${icon('star',16,flagged)}</button></div>${concealed||!example?'':`<div class="memory-example"><button data-action="speak-example" data-id="${entry.id}" aria-label="设备朗读例句：${esc(example[0])}"><span lang="en">${esc(example[0])}</span>${icon('sound',14)}</button><p class="memory-example-meaning">${esc(example[1])}</p></div>`}</div></div>`;
}
function filterMemory() {
  const query=memoryQuery.trim().toLowerCase();
  let visible=0;
  root.querySelectorAll('.memory-group').forEach(group=>{
    let count=0;
    group.querySelectorAll('.memory-entry').forEach(row=>{
      const entry=byId.get(row.dataset.id);
      row.hidden=Boolean(query && !`${entry.word} ${entry.meaning}`.toLowerCase().includes(query));
      if (!row.hidden) count++;
    });
    group.hidden=count===0;
    visible+=count;
  });
  root.querySelectorAll('.memory-section').forEach(section=>{
    section.hidden=![...section.querySelectorAll('.memory-group')].some(group=>!group.hidden);
  });
  const empty=root.querySelector('#memory-empty');
  if (empty) empty.hidden=visible>0;
}
root.addEventListener('input',event=>{
  if (event.target.id!=='memory-search') return;
  memoryQuery=event.target.value;
  stopSpeech();
  filterMemory();
});
function practiceHeader() {
  const unit = units.find(u=>u.id===unitId);
  return `<div class="practice-heading"><div class="practice-title"><h1>纸笔听写</h1><p>${practiceContext?esc(practiceContext):`${unitId?`Unit ${unitId} · `:''}${unit.title}${filter==='again'?' · 再练词':''}`}，慢慢写，认真记。</p></div><button class="text-button" data-action="${practiceReturnMode}">${icon('back',15)}${practiceReturnMode==='memory'?'回到速记':'回到词表'}</button></div>`;
}
function practiceView() {
  if (!round || !round.ids.length) return `${practiceHeader()}<div class="empty-state">${icon('book',36)}<h3>先选几条词汇吧</h3><p>回到词表，选择一个单元或加入几条再练词。</p><button class="primary-button" data-action="study">回到词表</button></div>`;
  if (round.index>=round.ids.length) return summaryView();
  const entry = byId.get(round.ids[round.index]);
  const total = round.ids.length;
  const done = round.results.length;
  const result = round.results.find(item=>item.id===entry.id);
  const dots=total<=10?`<span class="progress-dots" aria-hidden="true">${round.ids.map((id,i)=>`<i class="progress-dot ${round.results.some(item=>item.id===id)?'done':''} ${i===round.index?'current':''}"></i>`).join('')}</span>`:'';
  return `${practiceHeader()}<div class="practice-stepper" aria-label="练习步骤"><span class="${!round.revealed?'current':''}"><b class="step-index">1</b>听一听</span><b class="step-arrow">/</b><span class="${!round.revealed?'current':''}"><b class="step-index">2</b>纸上写</span><b class="step-arrow">/</b><span class="${round.revealed?'current':''}"><b class="step-index">3</b>核对答案</span></div>
  <section class="practice-card practice-question" aria-label="当前听写题">
    <div class="practice-card-top"><span>第 ${round.index+1} / ${total} 条</span>${dots}</div>
    <div class="practice-body">
      <div class="practice-listening"><p class="prompt-label">听一听，把记住的写在纸上</p><h2 class="practice-meaning" id="practice-prompt">${esc(entry.meaning)}</h2><button id="listen" class="listen-button" data-action="speak" data-id="${entry.id}" aria-label="重听当前题目" aria-keyshortcuts="Space">${icon('sound',20)}重听一遍</button><p class="practice-hint">先跟读，再动笔。<br>空格可以重听，左右键切换题目。</p></div>
      <div class="practice-checking" aria-label="答案与核对">
        <div class="practice-answer-content">${round.revealed?`<div class="answer-panel"><p class="prompt-label">${result?`本题已记为：${result.correct?'写对了':'再练练'}，可以重新核对`:'对照纸上的拼写，认真核对'}</p><div class="answer-word ${entry.word.length>15?'long':''}" lang="en">${coloredWord(entry.word)}</div><p class="ipa" lang="en">/${esc(entry.ipa)}/</p>${entry.note?`<p class="entry-note">${esc(entry.note)}</p>`:''}${phonicsLegend()}</div>`:`<div class="answer-placeholder">${icon('pencil',30)}<h3>先写，再核对</h3><p>在纸上写好后，<br>按回车或点击下方展开答案。</p></div>`}</div>
        <div class="practice-actions">${round.revealed?`<button id="grade-wrong" class="secondary-button" data-action="grade-wrong">${icon('repeat',17)}再练练</button><button id="grade-right" class="primary-button" data-action="grade-right" aria-keyshortcuts="Enter">${icon('check',17)}写对了</button>`:heardIds.has(entry.id)?`<button class="primary-button" data-action="reveal" aria-keyshortcuts="Enter">${icon('eye',17)}展开答案</button>`:`<button id="play-recording" class="primary-button" data-action="speak" data-id="${entry.id}" aria-keyshortcuts="Enter Space">${icon('sound',17)}播放录音</button>`}</div>
      </div>
    </div>
    <nav class="question-navigation" aria-label="切换听写题目"><button class="secondary-button" data-action="previous-question" aria-keyshortcuts="ArrowLeft" ${round.index===0?'disabled':''}>${icon('back',15)}上一题</button><span>已核对 ${done} / ${total}</span><button class="secondary-button" data-action="next-question" aria-keyshortcuts="ArrowRight" ${round.index===total-1&&done<total?'disabled':''}>${done===total&&round.index===total-1?'本组结果':'下一题'}${icon('arrow',15)}</button></nav>
    <div class="practice-progress" aria-hidden="true"><div class="practice-progress-fill" style="width:${done/total*100}%"></div></div>
  </section>
  <p class="keyboard-help"><span><kbd>←</kbd><kbd>→</kbd> 切换题目</span><span><kbd>空格</kbd> 重听</span><span><kbd>回车</kbd> 播放 / 展开 / 写对了</span></p><p class="practice-bottom">每题都核对后再完成本组，跳过的题目稍后会回到。<br><span data-voice-status>${voiceLabel()}</span> · 音标采用英式标注</p>`;
}
function summaryView() {
  const correct = round.results.filter(r=>r.correct).length;
  const wrong = round.results.length-correct;
  return `${practiceHeader()}<section class="practice-card"><div class="summary-body"><div class="summary-emblem">${icon('check',31)}</div><h2 id="summary-title" tabindex="-1">这一轮，认真写完了！</h2><p>记住几个，就进步一点。<br>${wrong?'再看看这些词，下一次会更熟悉。':'合上词表后，也可以再回忆一遍。'}</p><div class="summary-stats"><div class="summary-stat"><strong>${correct}</strong><span>手动核对写对</span></div><div class="summary-stat"><strong>${wrong}</strong><span>需要再练</span></div></div><div class="result-list">${round.results.map(result=>{const e=byId.get(result.id);return `<div class="result-row ${result.correct?'':'wrong'}">${icon(result.correct?'check':'repeat',17)}<span class="sr-only">${result.correct?'写对':'再练'}：</span><strong lang="en">${coloredWord(e.word)}</strong><span>${esc(e.meaning)}</span></div>`;}).join('')}</div><p class="summary-caption">结果已记录${wrong?'，需要再练的词已加入星标':''}。</p></div><div class="practice-actions"><button class="secondary-button" data-action="previous-question">${icon('back',16)}回看上一题</button>${wrong?`<button class="secondary-button" data-action="retry">${icon('repeat',16)}再练本组错词</button>`:''}<button class="primary-button" data-action="${practiceReturnMode}">${icon('book',16)}${practiceReturnMode==='memory'?'回到速记':'回到词表'}</button></div></section>`;
}
function render(focusSelector) {
  const active = document.activeElement;
  let restore = null;
  if (root.contains(active) && active.dataset.action) {
    restore = `[data-action="${active.dataset.action}"]${active.dataset.id?`[data-id="${active.dataset.id}"]`:''}`;
    const group=active.closest('.memory-group')?.dataset.group;
    if (group) restore=`[data-group="${group}"] ${restore}`;
  }
  document.body.classList.toggle('practice-mode',mode==='practice');
  renderNav();
  root.innerHTML = mode==='study'?studyView():mode==='memory'?memoryView():practiceView();
  if (mode==='memory') filterMemory();
  fitWordCards();
  updateVoiceStatus();
  prepareUnitRecording();
  try { localStorage.setItem(viewStorageKey,JSON.stringify({unitId,mode:mode==='practice'?practiceReturnMode:mode})); }
  catch { storageWarning(); }
  const target = focusSelector || restore;
  if (target) root.querySelector(target)?.focus({preventScroll:true});
}
function beginPractice(ids, context = '') {
  practiceContext = context;
  practiceReturnMode = mode==='memory'?'memory':'study';
  stopSpeech();
  speechNotice('');
  heardIds.clear();
  if (window.matchMedia('(max-width:760px)').matches) setReadingSettings(false,false);
  round = startRound(ids);
  mode = 'practice';
  render('#listen');
  document.querySelector('#main').scrollIntoView({block:'start'});
}
document.querySelector('#units').addEventListener('click',event=>{
  if (event.target.closest('[data-action="memory"]')) {
    stopSpeech(); speechNotice('');
    mode='memory'; round=null;
    render('#memory-title');
    document.querySelector('#main').scrollIntoView({block:'start'});
    announce('已进入全册串词速记。');
    return;
  }
  const button = event.target.closest('[data-unit]');
  if (!button) return;
  stopSpeech();
  speechNotice('');
  unitId = Number(button.dataset.unit);
  mode = 'study';
  filter = 'all';
  concealed = false;
  round = null;
  render();
  document.querySelector(`[data-unit="${unitId}"]`)?.focus({preventScroll:true});
  announce(`已切换到${unitId?`第 ${unitId} 单元`:'专有名词'}。`);
});
root.addEventListener('click',event=>{
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const action = button.dataset.action;
  if (action==='open-print') { openPrintDialog(); return; }
  if (action==='toggle-phonics') {
    phonicsEnabled=!phonicsEnabled;
    document.body.classList.toggle('phonics-off',!phonicsEnabled);
    root.querySelectorAll('[data-action="toggle-phonics"]').forEach(toggle=>{
      toggle.setAttribute('aria-pressed',String(phonicsEnabled));
    });
    try { localStorage.setItem(phonicsStorageKey,phonicsEnabled?'on':'off'); }
    catch { storageWarning(); }
    return;
  }
  if (action==='read-group'||action==='read-group-examples') { toggleAutoReading(button.dataset.group,action==='read-group-examples'); return; }
  if (action==='speak-example') { speak(examples[button.dataset.id][0],button,null,undefined,true); return; }
  if (action==='auto-read') { toggleAutoReading(); return; }
  if (action==='speak') {
    const entry=byId.get(button.dataset.id);
    if (entry) {
      const firstListen=mode==='practice'&&round?.ids[round.index]===entry.id&&!round.revealed&&!heardIds.has(entry.id);
      if (firstListen) { heardIds.add(entry.id); render('[data-action="reveal"]'); }
      speak(entry.speak,firstListen?root.querySelector('#listen'):button,entry.id);
    }
    return;
  }
  if (action==='flag') {
    if (readingQueue) stopSpeech();
    const id = button.dataset.id;
    const flagged = progress.again.includes(id);
    progress.again = flagged?progress.again.filter(i=>i!==id):[...progress.again,id];
    persist(); render(); announce(flagged?'已移出再练词。':'已加入再练词。'); return;
  }
  stopSpeech(); speechNotice('');
  if (action==='stop-reading') { root.querySelector('[data-action="auto-read"]')?.focus({preventScroll:true}); announce('自动朗读已结束。'); }
  else if (action==='study') { mode='study'; round=null; render('[data-action="practice"]'); }
  else if (action==='memory') { mode='memory'; round=null; render('#memory-title'); }
  else if (action==='practice') openDictationDialog();
  else if (action==='practice-group') {
    const group=memoryGroups.find(group=>group.id===button.dataset.group);
    if (group) beginPractice(group.ids,group.title);
  }
  else if (action==='all'||action==='again') { filter=action; render(); }
  else if (action==='conceal') { concealed=!concealed; render(); announce(concealed?'英文和音标已遮住。':'英文和音标已显示。'); }
  else if ((action==='previous-question'||action==='next-question') && round) {
    round=moveQuestion(round,action==='previous-question'?-1:1);
    render(round.index>=round.ids.length?'#summary-title':'#listen');
    announce(round.index>=round.ids.length?'本组核对结果。':`第 ${round.index+1} 条。`);
  }
  else if (action==='reveal' && round) { round=revealAnswer(round); render('#grade-right'); announce('答案已展开，请核对纸上的拼写。'); }
  else if ((action==='grade-right'||action==='grade-wrong') && round?.revealed) {
    const result={id:round.ids[round.index],correct:action==='grade-right'};
    const alreadyMarked=round.results.some(item=>item.id===result.id);
    const counts=progress.counts;
    round=markAnswer(round,result.correct);
    progress=applyResults(progress,[result]);
    if (alreadyMarked) progress.counts=counts;
    progress.last=round.results;
    persist();
    render(round.index>=round.ids.length?'#summary-title':'#listen');
    announce(round.index>=round.ids.length?'本轮核对完成。':`第 ${round.index+1} 条，请先听读，再写在纸上。`);
  }
  else if (action==='retry' && round) {
    heardIds.clear();
    round=startRound(round.results.filter(r=>!r.correct).map(r=>r.id));
    practiceContext=`错词重练 · ${round.ids.length} 条`;
    render('#listen');
  }
});
document.addEventListener('keydown',event=>{
  if (mode!=='practice' || !round?.ids.length || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const target=event.target instanceof Element?event.target:null;
  if (target?.closest('input,select,textarea,[contenteditable],a,.reading-settings,#reading-settings-toggle,#units')) return;
  const action=target?.closest('button')?.dataset.action;
  if (action && !['speak','reveal','grade-right','previous-question','next-question'].includes(action)) return;
  const active=round.index<round.ids.length;
  const selector=event.key==='ArrowLeft'?'[data-action="previous-question"]':
    event.key==='ArrowRight'?(active?'[data-action="next-question"]':null):
    event.key===' '?(active?'#listen':null):
    event.key==='Enter'?(active?(round.revealed?'#grade-right':heardIds.has(round.ids[round.index])?'[data-action="reveal"]':'#play-recording'):null):null;
  if (!selector) return;
  event.preventDefault();
  if (!event.repeat) root.querySelector(selector)?.click();
});
setReadingSettings(readingSettingsExpanded,false);
render();

const requestedPrint=new URLSearchParams(window.location.search).get('print');
if (requestedPrint==='dictation') printDictation.checked=true;
if (requestedPrint==='1'||requestedPrint==='dictation') openPrintDialog();
