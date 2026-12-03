const PAGE_WIDTH = 186;
const PAGE_HEIGHT = 272;
const MIN_COLUMN_WIDTH = 18;
const DEFAULT_FONT_SIZE = 11;

export function printTableLayout(entries, {rows, columns, rowHeight, widths, content, style, ipa, title, numbered, alignment = 'top', fontSize = DEFAULT_FONT_SIZE}) {
  if (!Number.isInteger(rows) || rows < 1 || rows > 24 ||
      !Number.isInteger(columns) || columns < 1 || columns > 6) {
    return {error:'每页可设 1–24 行、1–6 列。'};
  }

  const available = PAGE_WIDTH - widths.reduce((total, width) => total + (width ?? 0), 0);
  const automatic = widths.filter(width => width === null).length;
  if (widths.some(width => width !== null && (!Number.isFinite(width) || width < MIN_COLUMN_WIDTH)) ||
      available < automatic * MIN_COLUMN_WIDTH) {
    return {error:'每列至少 18 毫米，合计不可超过 186 毫米。'};
  }

  const availableHeight = PAGE_HEIGHT - (title ? 10 : 0);
  const height = rowHeight ?? availableHeight / rows;
  const selectedFontSize = style === 'table' ? fontSize : DEFAULT_FONT_SIZE;
  if (!Number.isInteger(selectedFontSize) || selectedFontSize < 8 || selectedFontSize > 28) {
    return {error:'内容字号可设为 8–28 磅。'};
  }
  const baseMinimum = 8 + (content === 'both' ? 5 : 0) + (ipa ? 4 : 0) +
    (style === 'four-lines' ? 12 : style === 'ruled' ? 4 : 0);
  const minimum = Math.max(8, Math.ceil(2.6 + (baseMinimum - 2.6) * selectedFontSize / DEFAULT_FONT_SIZE));
  if (!Number.isFinite(height) || height < minimum || height * rows > availableHeight + 0.001) {
    return {error:`当前内容的每行至少需要 ${minimum} 毫米，每页总行高最多 ${availableHeight} 毫米。`};
  }

  const pages = [];
  const pageSize = rows * columns;
  for (let offset = 0; offset < entries.length; offset += pageSize) {
    pages.push(entries.slice(offset, offset + pageSize));
  }
  return {
    pages, rows, columns, rowHeight: height, style, content, ipa, title, numbered, alignment, fontSize: selectedFontSize,
    widths: widths.map(width => width ?? available / automatic),
  };
}
