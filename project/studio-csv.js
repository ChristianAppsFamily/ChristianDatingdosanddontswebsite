/* Shared by the Studio import flow and its Node checks. */
const STUDIO_TRANSLATIONS = ['WEB','KJV','NKJV','ASV','BBE','YLT','NIV','ESV','NLT','NASB','CSB','RSV','NRSV','AMP','CEV','GNT','MSG','NET','ISV','LSB'];
const STUDIO_CSV_FIELDS = [
  'publication_date','scripture_text','scripture_reference','bible_translation','devotional_title','devotional_body',
  'do_headline','do_guidance','do_scripture_reference','dont_headline','dont_guidance','dont_scripture_reference',
];
const STUDIO_GUIDANCE_FIELDS = ['do_headline','do_guidance','do_scripture','dont_headline','dont_guidance','dont_scripture'];

function studioDateValid(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '') || value.startsWith('0000')) return false;
  const date = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function parseStudioCSV(text) {
  const normalized = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const read = [];
  let current = [], value = '', quoted = false, closed = false, row = 1, line = 1;
  const endField = () => { current.push(value); value = ''; closed = false; };
  const endRow = () => {
    endField();
    if (current.some(cell => cell.trim())) read.push({ cells: current, line: row });
    current = [];
    row = line + 1;
  };
  for (let index = 0; index < normalized.length; index++) {
    const char = normalized[index];
    if (quoted) {
      if (char === '"' && normalized[index + 1] === '"') { value += '"'; index++; }
      else if (char === '"') { quoted = false; closed = true; }
      else value += char;
    } else if (char === ',') endField();
    else if (char === '\n') endRow();
    else if (char === '"' && !value && !closed) quoted = true;
    else if (closed || char === '"') throw new Error('Invalid CSV quoting on line ' + line + '.');
    else value += char;
    if (char === '\n') line++;
  }
  if (quoted) throw new Error('Unclosed quoted field beginning on line ' + row + '.');
  if (value || current.length || closed) endRow();
  const headers = read.shift()?.cells.map(name => name.trim().toLowerCase());
  if (!headers || new Set(headers).size !== headers.length) throw new Error('The CSV header is missing or has duplicate columns.');
  const aliases = { publication_date: 'date', scripture_text: 'body', scripture_reference: 'reference', bible_translation: 'translation' };
  const columns = STUDIO_CSV_FIELDS.map(name => headers.includes(name) ? headers.indexOf(name) : headers.indexOf(aliases[name]));
  if (columns.slice(0, 4).includes(-1)) throw new Error('The CSV needs date, Scripture, reference and translation columns.');
  if (columns.slice(4, 6).filter(i => i >= 0).length === 1 ||
      ![0, 6].includes(columns.slice(6).filter(i => i >= 0).length)) {
    throw new Error('Include both devotional columns and all six guidance columns for content you’re importing.');
  }
  if (!read.length || read.length > 200) throw new Error('Choose a CSV with 1–200 content rows.');

  const rows = [], errors = [], dates = new Set();
  for (const { cells, line: rowLine } of read) {
    const [date,body,reference,translation,devotional_title,devotional_body,...guidance] = columns.map(i => cells[i]?.trim() ?? '');
    const version = translation.toUpperCase();
    let issue;
    if (cells.length !== headers.length) issue = 'Wrong number of columns.';
    else if (!studioDateValid(date)) issue = 'Use a valid publication date in YYYY-MM-DD format.';
    else if (dates.has(date)) issue = 'Duplicate publication date.';
    else if (!body || !reference || !translation) issue = 'Scripture, reference and translation are required.';
    else if (!STUDIO_TRANSLATIONS.includes(version)) issue = 'Unsupported translation ' + version + '.';
    else if (columns[4] >= 0 && (!devotional_title || !devotional_body)) issue = 'Both devotional fields are required.';
    else if (columns[6] >= 0 && guidance.some(text => !text)) issue = 'Both guidance cards must be complete.';
    else if ([body,reference,devotional_title,devotional_body,...guidance].some((text,i) =>
      [...text].length > [24000,240,240,40000,120,400,100,120,400,100][i])) issue = 'One or more fields exceed the editor limits.';
    if (issue) { errors.push('Line ' + rowLine + ' — ' + issue); continue; }
    dates.add(date);
    rows.push({ word: { date, body, reference, translation: version, devotional_title, devotional_body },
      ...(columns[6] >= 0 && { guidance: Object.fromEntries(STUDIO_GUIDANCE_FIELDS.map((key,i) => [key,guidance[i]])) }) });
  }
  return { rows, errors, legacy: columns[4] < 0 };
}
if (typeof module !== 'undefined' && module.exports) module.exports = { parseStudioCSV, studioDateValid, STUDIO_CSV_FIELDS };
