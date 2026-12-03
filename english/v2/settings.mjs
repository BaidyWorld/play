import {entries, units} from '../vocabulary.mjs';
import {dictationEntries, pronunciationGroups, orderDictation} from './dictation.mjs';

const dialog = document.createElement('dialog');
dialog.id = 'dictation-dialog';
dialog.setAttribute('aria-labelledby', 'dictation-title');
dialog.innerHTML = `
  <form>
    <header class="dictation-heading">
      <h2 id="dictation-title">听写设置</h2>
      <button class="secondary-button" type="button" data-cancel>关闭</button>
    </header>
    <fieldset>
      <legend>选单元 <small>可多选</small></legend>
      <div class="dictation-units">
        ${units.map(unit => `<label class="dictation-choice"><input type="checkbox" name="units" value="${unit.id}">
          <span>${unit.id ? `<small lang="en">Unit ${unit.id}</small> ` : ''}${unit.title}</span></label>`).join('')}
      </div>
    </fieldset>
    <fieldset>
      <legend>练什么</legend>
      <div class="dictation-scopes">
        <label class="dictation-choice"><input type="radio" name="scope" value="all" checked>全部词条</label>
        <label class="dictation-choice"><input type="radio" name="scope" value="same">同音词</label>
        <label class="dictation-choice"><input type="radio" name="scope" value="similar">近音词</label>
        <label class="dictation-choice"><input type="radio" name="scope" value="type">同类型</label>
      </div>
      <label class="dictation-select" id="dictation-type" hidden>词条类型
        <select name="type"><option value="word">单词</option><option value="phrase">短语</option><option value="sentence">句子</option></select>
      </label>
      <label class="dictation-select" id="dictation-group" hidden><span>词组</span><select name="group" lang="en"></select></label>
      <label class="dictation-choice dictation-review" hidden><input type="checkbox" name="review">只练再练词</label>
    </fieldset>
    <div class="dictation-last-row">
      <fieldset>
        <legend>按什么顺序</legend>
        <div class="dictation-orders">
          <label class="dictation-choice"><input type="radio" name="order" value="ordered" checked>课本顺序</label>
          <label class="dictation-choice"><input type="radio" name="order" value="random">随机打乱</label>
        </div>
      </fieldset>
      <label class="dictation-select dictation-quantity">听写题数 <select name="count"></select></label>
    </div>
    <footer class="dictation-footer">
      <span role="status" id="dictation-count-note"></span>
      <button class="primary-button" type="submit">开始听写</button>
    </footer>
  </form>`;
document.body.append(dialog);

export function openDictationSettings(unitId, reviewIds, beginPractice) {
  const form = dialog.querySelector('form');
  const fields = form.elements;
  const groupLabel = dialog.querySelector('#dictation-group');
  const reviewLabel = fields.review.closest('label');
  const countNote = dialog.querySelector('#dictation-count-note');
  const submit = form.querySelector('[type=submit]');
  let ids = [];
  let count = 5;

  function update() {
    const selectedUnits = new FormData(form).getAll('units').map(Number);
    const scope = fields.scope.value;
    const matching = dictationEntries(entries, {
      units: selectedUnits,
      type: scope === 'type' ? fields.type.value : 'all',
      reviewIds: fields.review.checked ? reviewIds : null,
    });
    dialog.querySelector('#dictation-type').hidden = scope !== 'type';
    const soundMode = scope === 'same' || scope === 'similar';
    const groups = soundMode ? pronunciationGroups(matching, scope) : [];
    const active = groups.find(group => group.id === fields.group.value) || groups[0];
    groupLabel.hidden = !active;
    groupLabel.querySelector('span').textContent = scope === 'same' ? '同音词组' : '近音参照词';
    fields.group.replaceChildren(...groups.map(group => new Option(`${group.label}（${group.ids.length}）`, group.id)));
    if (active) fields.group.value = active.id;
    ids = soundMode ? active?.ids || [] : matching.map(entry => entry.id);
    fields.count.replaceChildren(...(ids.length
      ? [new Option(`全部（${ids.length} 条）`, 'all'), ...ids.map((_, index) => new Option(`${index + 1} 条`, index + 1))]
      : [new Option('暂无词条', '')]));
    fields.count.disabled = submit.disabled = !ids.length;
    if (ids.length) {
      fields.count.value = count === 'all' ? 'all' : Math.min(count, ids.length);
      countNote.textContent = `本次听写 ${count === 'all' ? ids.length : fields.count.value} 条，共有 ${ids.length} 条可选。`;
    } else {
      countNote.textContent = selectedUnits.length ? '这个范围没有符合条件的词条，可以多选几个单元或更换类型。' : '请先选至少一个单元。';
    }
  }

  form.reset();
  fields.units.forEach(input => { input.checked = Number(input.value) === unitId; });
  reviewLabel.hidden = !reviewIds;
  fields.review.checked = Boolean(reviewIds);
  update();

  form.onchange = event => {
    if (event.target === fields.count) count = fields.count.value === 'all' ? 'all' : Number(fields.count.value);
    update();
  };
  dialog.querySelector('[data-cancel]').onclick = () => dialog.close();
  form.onsubmit = event => {
    event.preventDefault();
    if (!ids.length) return;
    const selectedUnits = new FormData(form).getAll('units');
    const context = selectedUnits.length > 1 ? '多单元听写' : units.find(unit => unit.id === Number(selectedUnits[0])).title;
    const size = fields.count.value === 'all' ? ids.length : Number(fields.count.value);
    dialog.close();
    beginPractice(orderDictation(ids, fields.order.value), context, size);
  };
  dialog.showModal();
}
