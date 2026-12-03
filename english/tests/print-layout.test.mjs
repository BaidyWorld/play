import test from 'node:test';
import assert from 'node:assert/strict';
import {printTableLayout} from '../print-layout.mjs';

test('custom print applies rows, column widths and selected lesson order across A4 pages', () => {
  const entries = ['a', 'b', 'c', 'd', 'e'];
  const layout = printTableLayout(entries, {rows: 2, columns: 2, rowHeight: 20, widths: [60, null]});
  assert.deepEqual(layout.widths, [60, 126]);
  assert.equal(layout.rowHeight, 20);
  assert.deepEqual(layout.pages, [['a', 'b', 'c', 'd'], ['e']]);
});

test('tables reject dimensions outside the A4 printable area and short writing rows', () => {
  const input = {rows: 10, columns: 2, widths: [100, null], rowHeight: 20};
  assert.ok(printTableLayout(['a'], {...input, rowHeight: 30}).error);
  assert.ok(printTableLayout(['a'], {...input, widths: [170, null]}).error);
  assert.ok(printTableLayout(['a'], {...input, style: 'four-lines', rowHeight: 10}).error);
  assert.equal(printTableLayout(['a'], {...input, style: 'ruled', rowHeight: null}).rowHeight, 27.2);
});

test('table content size defaults to 11 pt and fits against the configured row height', () => {
  const table = {rows:1, columns:1, widths:[null], rowHeight:12, style:'table', content:'both'};
  assert.equal(printTableLayout(['a'], {...table, rowHeight:20}).fontSize, 11);
  assert.equal(printTableLayout(['a'], {...table, fontSize:8}).fontSize, 8);
  assert.ok(printTableLayout(['a'], {...table, fontSize:24}).error);
  assert.equal(printTableLayout(['a'], {...table, rowHeight:40, fontSize:24}).fontSize, 24);
  assert.ok(printTableLayout(['a'], {...table, fontSize:29}).error);
  assert.equal(printTableLayout(['a'], {...table, rowHeight:30, style:'four-lines', fontSize:24}).fontSize, 11);
});
