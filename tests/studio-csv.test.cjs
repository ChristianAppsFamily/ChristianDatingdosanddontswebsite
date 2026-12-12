const assert = require('node:assert/strict');
const test = require('node:test');
const { parseStudioCSV, STUDIO_CSV_FIELDS } = require('../project/studio-csv.js');

const csvRow = values => values.map(value => '"' + value.replace(/"/g,'""') + '"').join(',');
const titleAndBody = ['Listen with grace','A sentence with "quoted words", and a comma.\n\nAnother paragraph with café and wisdom.'];
const guidance = ['Ask for counsel','Invite a trusted friend to listen.','Proverbs 15:22','Avoid rushing','Give yourself time.','James 1:19'];

test('imports UTF-8, quoted commas and multiline devotional paragraphs as one draft', () => {
  const row = ['2027-02-08','Test Scripture','Psalm 3:3','web',...titleAndBody,...guidance];
  const parsed = parseStudioCSV('\uFEFF' + STUDIO_CSV_FIELDS.join(',') + '\r\n' + csvRow(row).replace(/\n/g,'\r\n'));
  assert.deepEqual(parsed.errors,[]);
  assert.equal(parsed.rows.length,1);
  assert.equal(parsed.rows[0].word.devotional_body,titleAndBody[1]);
  assert.equal(parsed.rows[0].word.translation,'WEB');
  assert.equal(parsed.rows[0].guidance.dont_scripture,'James 1:19');
});

test('flags duplicate dates, impossible dates, missing fields and unsupported translations independently', () => {
  const row = ['2027-02-08','Test Scripture','Psalm 3:3','WEB',...titleAndBody,...guidance];
  const broken = [
    row,row,['2027-02-30',...row.slice(1)],['2027-02-12',...row.slice(1,3),'UNKNOWN',...row.slice(4)],
    ['2027-02-13',...row.slice(1,5),'',...row.slice(6)],
  ];
  const parsed = parseStudioCSV(STUDIO_CSV_FIELDS.join(',') + '\n' + broken.map(csvRow).join('\n'));
  assert.equal(parsed.rows.length,1);
  assert.equal(parsed.errors.length,4);
  for (const [index,message] of [/Duplicate/,/valid publication date/,/Unsupported translation/,/devotional fields/].entries()) {
    assert.match(parsed.errors[index],message);
  }
});

test('accepts legacy Scripture columns as drafts and rejects malformed quoting', () => {
  const header = 'date,body,reference,translation\n';
  const legacy = parseStudioCSV(header + csvRow(['2027-01-01','Scripture','Romans 8:28','KJV']));
  assert.equal(legacy.legacy,true);
  assert.equal(legacy.rows[0].word.devotional_body,'');
  assert.throws(() => parseStudioCSV(header+'2027-01-01,"unfinished'),/Unclosed quoted field/);
});
